import { z } from "zod";
import { normalizeMobile } from "./normalize";

export const mobile = z
  .string()
  .max(20)
  .transform((v, ctx) => {
    const m = normalizeMobile(v);
    if (!m) {
      ctx.addIssue({ code: "custom", message: "شماره موبایل معتبر نیست" });
      return z.NEVER;
    }
    return m;
  });

export const password = z
  .string()
  .min(10, "گذرواژه باید حداقل ۱۰ نویسه باشد")
  .max(128)
  .regex(/(?=.*\D)/, "گذرواژه نمی‌تواند فقط عدد باشد");

export const otpCode = z.string().regex(/^\d{6}$/, "کد باید ۶ رقم باشد");
export const id = z.coerce.number().int().positive().max(2147483647);
export const shortText = (max = 200) => z.string().trim().min(1, "الزامی است").max(max);
export const longText = (max = 20000) => z.string().trim().max(max);
export const slug = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9\u0621-\u06cc-]+$/, "فقط حروف کوچک، عدد و خط تیره");
export const date = z.iso.datetime({ offset: true }).transform((v) => new Date(v));
export const optionalDate = date.nullable().optional();
