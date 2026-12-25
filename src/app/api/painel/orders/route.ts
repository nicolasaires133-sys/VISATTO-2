import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { crew, ok } from "@/lib/http";
import { planState } from "@/lib/plans";
import { readLoyalty, stampsOf } from "@/lib/loyalty";

// Pedidos das últimas 24h (ou ativos), com itens. O painel consulta a cada poucos segundos.
export async function GET() {
  const c = await crew("cozinha", "garcom", "caixa");
  if (c instanceof NextResponse) return c;
  const { r, role } = c;
  const db = await getDB();
  const orders = await db.query(
    `SELECT id, number, channel, table_label, customer_name, customer_phone, address, notes, status,
            subtotal_cents, delivery_fee_cents, total_cents, ai_cents, created_at, updated_at, payment, change_for_cents, closed_at,
            pickup, zone, coupon_code, discount_cents
       FROM orders
      WHERE restaurant_id=$1${role === "garcom" ? " AND channel='mesa'" : ""}
        AND (created_at > NOW() - INTERVAL '24 hours' OR status IN ('novo','preparo','pronto','saiu'))
      ORDER BY created_at DESC
      LIMIT 200`,
    [r.id]
  );
  const ids = orders.map((o) => o.id);
  const items = ids.length
    ? await db.query(
        `SELECT order_id, name, qty, notes, price_cents, via_ai FROM order_items WHERE order_id = ANY($1::text[])`,
        [ids]
      )
    : [];
  const byOrder = new Map<string, any[]>();
  for (const it of items) {
    if (!byOrder.has(it.order_id)) byOrder.set(it.order_id, []);
    byOrder.get(it.order_id)!.push(it);
  }
  // chamados das mesas ("chamar atendente" / "pedir a conta") ainda abertos
  // cartão fidelidade completo: avisa no pedido para a equipe entregar o prêmio
  const l = readLoyalty(r.loyalty);
  const rewards = new Map<string, boolean>();
  if (l.on && planState(r).pro && (role === "dono" || role === "caixa"))
    for (const o of orders.filter((o) => o.customer_phone && !["entregue", "cancelado"].includes(o.status)).slice(0, 30))
      if (!rewards.has(o.customer_phone)) rewards.set(o.customer_phone, (await stampsOf(r.id, o.customer_phone, l)).ready);
  const calls = role === "cozinha" ? [] : await db.query(
    `SELECT id, table_label, type, reason, amount_cents, method, created_at FROM calls
      WHERE restaurant_id=$1 AND status='aberto' AND created_at > NOW() - INTERVAL '6 hours'
      ORDER BY created_at`,
    [r.id]
  );
  return ok({
    orders: orders.map((o) => ({ ...(role === "cozinha" ? kitchenView(o) : role === "garcom" ? { ...o, customer_phone: "" } : o), items: (byOrder.get(o.id) ?? []).map((i) => (role === "cozinha" ? { ...i, price_cents: 0 } : i)), reward: rewards.get(o.customer_phone) ? l.reward : "" })),
    calls,
    bookings: await novasReservas(db, r.id, role),
  });
}

/** Reservas esperando resposta, para o aviso no menu. */
async function novasReservas(db: Awaited<ReturnType<typeof getDB>>, rid: string, role: string) {
  if (role === "cozinha") return 0;
  const [x] = await db.query<{ n: number }>(`SELECT ((SELECT COUNT(*) FROM bookings WHERE restaurant_id=$1 AND status='pedida' AND day >= (NOW() AT TIME ZONE 'America/Sao_Paulo')::date) + (SELECT COUNT(*) FROM waitlist WHERE restaurant_id=$1 AND status='esperando' AND created_at > NOW() - INTERVAL '8 hours'))::int AS n`, [rid]);
  return x?.n ?? 0;
}

/** A cozinha não precisa de telefone, endereço nem valores: esses dados nem saem do servidor. */
function kitchenView(o: any) {
  return { ...o, customer_phone: "", address: "", zone: "", payment: "", change_for_cents: 0, subtotal_cents: 0, delivery_fee_cents: 0, total_cents: 0, ai_cents: 0, coupon_code: "", discount_cents: 0 };
}
