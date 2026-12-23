// Cupom de desconto (só para entrega e retirada). O cálculo é o mesmo no celular e no servidor;
// quem decide o valor cobrado é sempre o servidor.
export type CouponKind = "pct" | "valor" | "frete";
export type Coupon = { code: string; kind: CouponKind; value: number; min_order_cents: number };

/** "bem vindo10" → "BEMVINDO10" */
export function cleanCode(v: unknown) {
  return String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
}

/** Quanto o cupom tira do pedido. O desconto nunca passa do valor dos pratos (nem da taxa, no frete grátis). */
export function couponDiscount(c: Coupon | null | undefined, subtotal: number, fee: number) {
  if (!c || subtotal < c.min_order_cents) return 0;
  if (c.kind === "pct") return Math.min(subtotal, Math.round((subtotal * c.value) / 100));
  if (c.kind === "valor") return Math.min(subtotal, c.value);
  return Math.max(0, fee);
}

export function couponLabel(c: Pick<Coupon, "kind" | "value">) {
  if (c.kind === "pct") return `${c.value}% de desconto`;
  if (c.kind === "valor") return `R$ ${(c.value / 100).toFixed(2).replace(".", ",")} de desconto`;
  return "Entrega grátis";
}
