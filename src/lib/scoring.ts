export type Criterion = { id: number; maxScore: number; weight: number };

/** Weighted score on a 0–100 scale. Throws on missing, unknown or out-of-range scores. */
export function weightedTotal(criteria: Criterion[], scores: Record<string, number>): number {
  if (!criteria.length) throw new Error("معیار داوری تعریف نشده است");
  const known = new Set(criteria.map((c) => String(c.id)));
  if (Object.keys(scores).some((k) => !known.has(k))) throw new Error("معیار ناشناخته");
  let sum = 0;
  let weights = 0;
  for (const c of criteria) {
    const s = scores[String(c.id)];
    if (typeof s !== "number" || !Number.isFinite(s)) throw new Error("همه معیارها باید امتیاز داشته باشند");
    if (s < 0 || s > c.maxScore) throw new Error("امتیاز خارج از بازه مجاز است");
    sum += (s / c.maxScore) * c.weight;
    weights += c.weight;
  }
  return Math.round((sum / weights) * 10000) / 100;
}

export function average(values: number[]): number | null {
  if (!values.length) return null;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100;
}
