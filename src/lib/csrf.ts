/**
 * CSRF defence for state-changing requests:
 * 1. a custom header that a cross-origin page cannot send without a CORS preflight (we allow none), and
 * 2. when the browser sends Origin, it must match this deployment (APP_URL or the proxied Host).
 */
export function isCsrfSafe(headers: Headers, appUrl?: string): boolean {
  if (headers.get("x-csrf") !== "1") return false;
  if (headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = headers.get("origin");
  if (!origin) return true;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const allowed = new Set<string>();
  if (appUrl) {
    try {
      allowed.add(new URL(appUrl).host);
    } catch {
      /* ignore malformed APP_URL */
    }
  }
  for (const h of [headers.get("x-forwarded-host"), headers.get("host")]) {
    if (h) allowed.add(h.split(",")[0].trim());
  }
  return allowed.has(originHost);
}
