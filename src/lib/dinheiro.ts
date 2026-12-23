/** "R$ 1.234,50", "45.90" ou "45" em centavos (número já é centavos). */
export function toCents(v: unknown): number {
  if (typeof v === "number") return Math.max(0, Math.round(v));
  if (typeof v === "string") {
    let t = v.replace(/[^0-9.,]/g, "");
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    else if ((t.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(t)) t = t.replace(/\./g, "");
    const n = Number(t);
    return Number.isFinite(n) ? Math.max(0, Math.round(n * 100)) : 0;
  }
  return 0;
}
