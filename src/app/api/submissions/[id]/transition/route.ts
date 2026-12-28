import { z } from "zod";
import { intParam, readJson, route } from "@/lib/api";
import { forbidden } from "@/lib/errors";
import { transition } from "@/lib/submissions";
import { STATUSES } from "@/lib/workflow";
import { longText } from "@/lib/validators";

export const POST = route({}, async ({ req, user, params, ip }) => {
  const body = await readJson(
    req,
    z.object({
      to: z.enum(STATUSES),
      version: z.number().int(),
      note: longText(1000).default(""),
      as: z.enum(["owner", "staff"]).default("owner"),
    }),
  );
  if (!user.permissions.has(body.as === "staff" ? "submission.review" : "submission.create")) throw forbidden();
  await transition({ id: intParam(params.id), to: body.to, actor: user, kind: body.as, note: body.note, version: body.version, ip });
});
