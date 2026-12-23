import { NextResponse } from "next/server";
import { getDB, newId } from "@/lib/db";
import { fail, ok, owner, toCents } from "@/lib/http";
import { cleanCode } from "@/lib/coupons";

export async function GET() {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const db = await getDB();
  return ok({
    coupons: await db.query(
      `SELECT c.id, c.code, c.kind, c.value, c.min_order_cents, c.max_uses, c.once_per_customer, c.active, to_char(c.expires_on,'YYYY-MM-DD') AS expires_on,
              (c.expires_on IS NOT NULL AND c.expires_on < (NOW() AT TIME ZONE 'America/Sao_Paulo')::date) AS expired,
              COUNT(o.id)::int AS uses, COALESCE(SUM(o.total_cents),0)::int AS revenue, COALESCE(SUM(o.discount_cents),0)::int AS discount
         FROM coupons c LEFT JOIN orders o ON o.restaurant_id=c.restaurant_id AND o.coupon_code=c.code AND o.status<>'cancelado'
        WHERE c.restaurant_id=$1 GROUP BY c.id ORDER BY c.created_at DESC`,
      [r.id]
    ),
  });
}

export async function POST(req: Request) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const b = await req.json().catch(() => ({}));
  const code = cleanCode(b.code);
  if (code.length < 3) return fail("O código precisa ter pelo menos 3 letras ou números.");
  const kind = ["pct", "valor", "frete"].includes(b.kind) ? String(b.kind) : "";
  if (!kind) return fail("Escolha o tipo de desconto.");
  const value = kind === "pct" ? Math.round(Number(String(b.value ?? "").replace(",", "."))) : kind === "valor" ? toCents(b.value ?? 0) : 0;
  if (kind === "pct" && !(value >= 1 && value <= 90)) return fail("O desconto precisa ficar entre 1% e 90%.");
  if (kind === "valor" && !(value >= 100 && value <= 100000)) return fail("O desconto precisa ficar entre R$ 1,00 e R$ 1.000,00.");
  const min = Math.min(10_000_00, Math.max(0, toCents(b.min_order ?? 0)));
  if (kind === "valor" && min < value + 100) return fail("O pedido mínimo precisa ser maior que o desconto, para o pedido nunca sair de graça.");
  const max = Math.min(100000, Math.max(0, Math.floor(Number(b.max_uses) || 0)));
  const day = /^\d{4}-\d{2}-\d{2}$/.test(String(b.expires_on || "")) && !Number.isNaN(Date.parse(b.expires_on)) ? String(b.expires_on) : null;
  const db = await getDB();
  const [{ n }] = await db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM coupons WHERE restaurant_id=$1`, [r.id]);
  if (n >= 100) return fail("Você já tem 100 cupons. Apague os que não usa mais.");
  const rows = await db.query(
    `INSERT INTO coupons (id, restaurant_id, code, kind, value, min_order_cents, max_uses, once_per_customer, expires_on)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::date) ON CONFLICT (restaurant_id, code) DO NOTHING RETURNING id`,
    [newId(), r.id, code, kind, value, min, max, b.once_per_customer !== false, day]
  );
  if (!rows.length) return fail(`Já existe um cupom ${code}.`);
  return ok({ ok: true, code });
}
