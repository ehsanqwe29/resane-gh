import { z, ZodError } from "zod";
import { getCurrentUser, type CurrentUser } from "./auth";
import { isCsrfSafe } from "./csrf";
import { env } from "./env";
import { forbidden, HttpError } from "./errors";
import type { Permission } from "./rbac";

export function clientIp(req: Request): string {
  const chain = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return chain[Math.max(chain.length - env.trustProxyHops, 0)] ?? "unknown";
}

export async function readJson<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  if (Number(req.headers.get("content-length") ?? 0) > 200_000) throw new HttpError(413, "حجم درخواست زیاد است");
  const text = await req.text();
  if (text.length > 200_000) throw new HttpError(413, "حجم درخواست زیاد است");
  let data: unknown;
  try {
    data = JSON.parse(text || "{}");
  } catch {
    throw new HttpError(400, "ساختار درخواست نامعتبر است");
  }
  return schema.parse(data);
}

export function intParam(v: string | undefined): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0 || n > 2147483647) throw new HttpError(404, "مورد درخواستی پیدا نشد");
  return n;
}

type Ctx<U> = { req: Request; params: Record<string, string>; user: U; ip: string };
type Options = { auth?: boolean; permission?: Permission };

function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json({ error: err.message, ...err.extra }, { status: err.status });
  }
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    return Response.json(
      { error: `ورودی نامعتبر: ${issue?.path.join(".") || "درخواست"} — ${issue?.message}` },
      { status: 400 },
    );
  }
  const code = (err as { code?: string }).code ?? (err as { cause?: { code?: string } }).cause?.code;
  if (code === "23505") return Response.json({ error: "این مقدار قبلاً ثبت شده است" }, { status: 409 });
  if (code === "23503") return Response.json({ error: "این مورد به داده‌های دیگری وابسته است" }, { status: 409 });
  if (code === "23514") return Response.json({ error: "مقادیر وارد شده مجاز نیست" }, { status: 400 });
  console.error(JSON.stringify({ level: "error", msg: "unhandled api error", error: String((err as Error)?.stack ?? err) }));
  return Response.json({ error: "خطای داخلی سرور" }, { status: 500 });
}

type NextCtx = { params: Promise<Record<string, string | string[] | undefined>> };

function build<U>(opts: Options, handler: (ctx: Ctx<U>) => Promise<unknown>) {
  return async (req: Request, context: NextCtx): Promise<Response> => {
    try {
      if (!["GET", "HEAD"].includes(req.method) && !isCsrfSafe(req.headers, env.appUrl)) {
        throw new HttpError(403, "درخواست از مبدأ نامعتبر (CSRF)");
      }
      let user: CurrentUser | null = null;
      if (opts.auth !== false || opts.permission) {
        user = await getCurrentUser();
        if (!user && opts.auth !== false) throw new HttpError(401, "ابتدا وارد حساب کاربری شوید");
        if (opts.permission && !user?.permissions.has(opts.permission)) throw forbidden();
      }
      const params = ((await context?.params) ?? {}) as Record<string, string>;
      const result = await handler({ req, params, user: user as U, ip: clientIp(req) });
      return result instanceof Response ? result : Response.json(result ?? { ok: true });
    } catch (err) {
      return errorResponse(err);
    }
  };
}

/** Authenticated route, optionally requiring a permission. */
export const route = (opts: Options, handler: (ctx: Ctx<CurrentUser>) => Promise<unknown>) =>
  build<CurrentUser>(opts, handler);

/** Route that does not require a session. CSRF is still enforced on writes. */
export const publicRoute = (handler: (ctx: Ctx<null>) => Promise<unknown>) => build<null>({ auth: false }, handler);
