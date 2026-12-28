import { describe, expect, it } from "vitest";
import { isCsrfSafe } from "@/lib/csrf";
import { parseRange, sanitizeFileName, sniff } from "@/lib/filetypes";
import { isSafeUrl, normalizeMobile } from "@/lib/normalize";
import { hashPassword, verifyPassword } from "@/lib/password";
import { canModifyUser, permissionsFor } from "@/lib/rbac";
import { average, weightedTotal } from "@/lib/scoring";
import { canTransition, STATUSES } from "@/lib/workflow";

describe("mobile numbers", () => {
  it("normalises Persian digits and country prefixes", () => {
    expect(normalizeMobile("۰۹۱۲۳۴۵۶۷۸۹")).toBe("09123456789");
    expect(normalizeMobile("+98 912 345 6789")).toBe("09123456789");
    expect(normalizeMobile("00989123456789")).toBe("09123456789");
    expect(normalizeMobile("12345")).toBeNull();
  });
});

describe("safe URLs", () => {
  it("rejects script and protocol-relative URLs", () => {
    expect(isSafeUrl("/news/a")).toBe(true);
    expect(isSafeUrl("https://example.ir/x")).toBe(true);
    for (const bad of ["javascript:alert(1)", "//evil.com", "data:text/html,x", "/\\evil.com"]) {
      expect(isSafeUrl(bad)).toBe(false);
    }
  });
});

describe("passwords", () => {
  it("hashes with a random salt and verifies", async () => {
    const a = await hashPassword("correct horse battery");
    expect(a).not.toBe(await hashPassword("correct horse battery"));
    expect(await verifyPassword("correct horse battery", a)).toBe(true);
    expect(await verifyPassword("wrong", a)).toBe(false);
    expect(await verifyPassword("anything", null)).toBe(false);
  });
});

describe("file signatures", () => {
  it("requires content to match the extension", () => {
    const png = Buffer.from("89504e470d0a1a0a0000", "hex");
    expect(sniff("a.png", png)?.kind).toBe("image");
    expect(sniff("a.jpg", png)).toBeNull();
    expect(sniff("a.svg", Buffer.from("<svg>"))).toBeNull();
    expect(sniff("a.__proto__", png)).toBeNull();
  });
  it("sanitises names", () => {
    expect(sanitizeFileName("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFileName('a"<b>.png')).toBe("ab.png");
  });
  it("parses ranges", () => {
    expect(parseRange("bytes=0-9", 100)).toEqual({ start: 0, end: 9 });
    expect(parseRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=200-", 100)).toBe("invalid");
    expect(parseRange(null, 100)).toBeNull();
  });
});

describe("CSRF", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("needs the custom header and a matching origin", () => {
    expect(isCsrfSafe(h({ host: "a.ir" }))).toBe(false);
    expect(isCsrfSafe(h({ host: "a.ir", "x-csrf": "1", origin: "https://a.ir" }))).toBe(true);
    expect(isCsrfSafe(h({ host: "a.ir", "x-csrf": "1", origin: "https://evil.ir" }))).toBe(false);
    expect(isCsrfSafe(h({ host: "internal", "x-csrf": "1", origin: "https://a.ir" }), "https://a.ir")).toBe(true);
    expect(isCsrfSafe(h({ host: "a.ir", "x-csrf": "1", "sec-fetch-site": "cross-site" }))).toBe(false);
  });
});

describe("workflow", () => {
  it("never lets owners approve their own work", () => {
    for (const from of STATUSES) {
      for (const to of ["approved", "in_judging", "judged", "awarded", "rejected", "under_review"]) {
        expect(canTransition(from, to, "owner")).toBe(false);
      }
    }
    expect(canTransition("draft", "submitted", "owner")).toBe(true);
    expect(canTransition("draft", "approved", "staff")).toBe(false);
  });
});

describe("scoring", () => {
  const criteria = [{ id: 1, maxScore: 20, weight: 3 }, { id: 2, maxScore: 10, weight: 1 }];
  it("weights criteria onto a 0-100 scale", () => {
    expect(weightedTotal(criteria, { "1": 20, "2": 0 })).toBe(75);
    expect(weightedTotal(criteria, { "1": 10, "2": 10 })).toBe(62.5);
    expect(average([75, 62.5])).toBe(68.75);
    expect(average([])).toBeNull();
  });
  it("rejects missing, unknown and out-of-range scores", () => {
    expect(() => weightedTotal(criteria, { "1": 10 })).toThrow();
    expect(() => weightedTotal(criteria, { "1": 21, "2": 1 })).toThrow();
    expect(() => weightedTotal(criteria, { "1": 1, "2": 1, "3": 1 })).toThrow();
  });
});

describe("RBAC", () => {
  it("limits each role", () => {
    expect([...permissionsFor(["participant"])]).toEqual(["submission.create"]);
    expect([...permissionsFor(["judge"])]).toEqual(["evaluation.submit"]);
    expect(permissionsFor(["editor"]).has("user.manage")).toBe(false);
    expect(permissionsFor(["admin"]).has("role.manage_admins")).toBe(false);
    expect(permissionsFor(["nonsense"]).size).toBe(0);
  });
  it("stops admins from creating or touching admins", () => {
    expect(canModifyUser(["admin"], ["participant"], ["judge"])).toBe(true);
    expect(canModifyUser(["admin"], ["participant"], ["superadmin"])).toBe(false);
    expect(canModifyUser(["admin"], ["admin"], [])).toBe(false);
    expect(canModifyUser(["superadmin"], ["admin"], ["superadmin"])).toBe(true);
    expect(canModifyUser(["secretary"], ["participant"])).toBe(false);
  });
});
