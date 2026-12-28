import { afterEach, describe, expect, it, vi } from "vitest";
import { sendOtpSms, smsConfig } from "@/lib/sms";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("SMS providers", () => {
  it("is off unless provider, key and template are all set", () => {
    vi.stubEnv("SMS_PROVIDER", "kavenegar");
    vi.stubEnv("SMS_API_KEY", "");
    expect(smsConfig()).toBeNull();
  });

  it("builds the SMS.ir verify request and treats provider errors as failures", async () => {
    vi.stubEnv("SMS_PROVIDER", "smsir");
    vi.stubEnv("SMS_API_KEY", "k");
    vi.stubEnv("SMS_TEMPLATE", "123456");
    const fetchMock = vi.fn().mockResolvedValueOnce(Response.json({ status: 1 })).mockResolvedValueOnce(Response.json({ status: 0 }));
    vi.stubGlobal("fetch", fetchMock);
    await sendOtpSms("09120000000", "111222");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.sms.ir/v1/send/verify");
    expect(init.headers["x-api-key"]).toBe("k");
    expect(JSON.parse(init.body)).toEqual({ mobile: "09120000000", templateId: 123456, parameters: [{ name: "Code", value: "111222" }] });
    await expect(sendOtpSms("09120000000", "111222")).rejects.toThrow(/rejected/);
  });
});
