import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { fail, ok, owner } from "@/lib/http";
import { ARREDONDAR, novoPreco, type Arredonda } from "@/lib/reajuste";

// Reajuste em lote. Devolve os preços de antes, para o botão "Desfazer".
export async function POST(req: Request) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const b = await req.json().catch(() => ({}));
  const db = await getDB();
  const grava = (l: { id: string; price_cents: number }[]) =>
    db.query(
      `UPDATE items i SET price_cents = x.p FROM jsonb_to_recordset($2::jsonb) AS x(id text, p int) WHERE i.id = x.id AND i.restaurant_id = $1`,
      [r.id, JSON.stringify(l.map((x) => ({ id: x.id, p: x.price_cents })))]
    );
  if (Array.isArray(b.voltar)) {
    const l = b.voltar.slice(0, 1000).map((x: any) => ({ id: String(x?.id ?? ""), price_cents: Math.round(Number(x?.price_cents)) })).filter((x: any) => x.id && x.price_cents >= 0 && x.price_cents < 10_000_000);
    await grava(l);
    return ok({ n: l.length });
  }
  const pct = Number(String(b.pct ?? "").replace(",", "."));
  if (!Number.isFinite(pct) || pct === 0 || Math.abs(pct) > 50) return fail("Use uma porcentagem entre -50 e 50.");
  const round: Arredonda = ARREDONDAR.some((x) => x.id === b.round) ? b.round : "nao";
  const cats = Array.isArray(b.categories) ? b.categories.map(String) : null;
  const items = await db.query<{ id: string; price_cents: number; category_id: string | null }>(`SELECT id, price_cents, category_id FROM items WHERE restaurant_id=$1`, [r.id]);
  const antes = items.filter((i) => !cats || cats.includes(i.category_id ?? "")).filter((i) => novoPreco(i.price_cents, pct, round) !== i.price_cents);
  await grava(antes.map((i) => ({ id: i.id, price_cents: novoPreco(i.price_cents, pct, round) })));
  return ok({ n: antes.length, antes: antes.map(({ id, price_cents }) => ({ id, price_cents })) });
}
