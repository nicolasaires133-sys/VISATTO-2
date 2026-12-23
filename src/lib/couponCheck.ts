// Regras do cupom conferidas no banco: ativo, dentro do prazo, limite de usos e uma vez por cliente.
import type { Coupon } from "./coupons";

type Q = { query: <T = any>(sql: string, params?: unknown[]) => Promise<T[]> };
export type CouponRow = Coupon & { id: string; max_uses: number; once_per_customer: boolean; active: boolean; expired: boolean };
const brl = (c: number) => `R$ ${(c / 100).toFixed(2).replace(".", ",")}`;

export async function findCoupon(db: Q, restaurantId: string, code: string): Promise<CouponRow | null> {
  if (!code) return null;
  const [c] = await db.query<CouponRow>(
    `SELECT id, code, kind, value, min_order_cents, max_uses, once_per_customer, active,
            (expires_on IS NOT NULL AND expires_on < (NOW() AT TIME ZONE 'America/Sao_Paulo')::date) AS expired
       FROM coupons WHERE restaurant_id=$1 AND code=$2`,
    [restaurantId, code]
  );
  return c ?? null;
}

/** Devolve o motivo de o cupom não valer, ou "" se vale. Pedido recusado não conta como uso. */
export async function couponProblem(db: Q, restaurantId: string, c: CouponRow | null, o: { subtotal: number; phone: string; pickup: boolean }): Promise<string> {
  if (!c || !c.active) return "Este cupom não existe ou não está mais valendo.";
  if (c.expired) return "Este cupom já venceu.";
  if (c.kind === "frete" && o.pickup) return "Este cupom é de entrega grátis e não vale para retirada.";
  if (o.subtotal < c.min_order_cents) return `Este cupom vale para pedidos a partir de ${brl(c.min_order_cents)}.`;
  if (c.max_uses > 0) {
    const [{ n }] = await db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM orders WHERE restaurant_id=$1 AND coupon_code=$2 AND status<>'cancelado'`, [restaurantId, c.code]);
    if (n >= c.max_uses) return "Este cupom já foi usado o máximo de vezes.";
  }
  // compara os 10 ou 11 últimos números, com ou sem o 55 na frente
  const tel = o.phone.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  if (c.once_per_customer && tel.length >= 10) {
    const [{ n }] = await db.query<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM orders WHERE restaurant_id=$1 AND coupon_code=$2 AND status<>'cancelado' AND customer_phone IN ($3,$4)`,
      [restaurantId, c.code, tel, `55${tel}`]
    );
    if (n > 0) return "Você já usou este cupom. Ele vale uma vez por cliente.";
  }
  return "";
}
