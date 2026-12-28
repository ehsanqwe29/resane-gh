/**
 * OTP delivery through Iranian SMS providers.
 * A successful response means the provider accepted the message, not that the handset received it.
 */
export function smsConfig() {
  const provider = process.env.SMS_PROVIDER;
  const apiKey = process.env.SMS_API_KEY;
  const template = process.env.SMS_TEMPLATE;
  if ((provider !== "kavenegar" && provider !== "smsir") || !apiKey || !template) return null;
  return { provider, apiKey, template, baseUrl: process.env.SMS_API_BASE_URL || null };
}

export async function sendOtpSms(mobile: string, code: string): Promise<void> {
  const cfg = smsConfig();
  if (!cfg) throw new Error("SMS provider is not configured");
  let res: Response;
  if (cfg.provider === "kavenegar") {
    const base = cfg.baseUrl ?? "https://api.kavenegar.com";
    const query = new URLSearchParams({ receptor: mobile, token: code, template: cfg.template });
    res = await fetch(`${base}/v1/${encodeURIComponent(cfg.apiKey)}/verify/lookup.json?${query}`, {
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => null)) as { return?: { status?: number } } | null;
    if (!res.ok || body?.return?.status !== 200) {
      // Never log the URL: it contains the API key.
      throw new Error(`kavenegar rejected request (http ${res.status}, status ${body?.return?.status})`);
    }
  } else {
    const base = cfg.baseUrl ?? "https://api.sms.ir";
    res = await fetch(`${base}/v1/send/verify`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": cfg.apiKey },
      body: JSON.stringify({
        mobile,
        templateId: Number(cfg.template),
        parameters: [{ name: process.env.SMS_TEMPLATE_PARAM || "Code", value: code }],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => null)) as { status?: number } | null;
    if (!res.ok || body?.status !== 1) {
      throw new Error(`sms.ir rejected request (http ${res.status}, status ${body?.status})`);
    }
  }
}
