// Assinatura do restaurante: situação, Pix do plano escolhido e aviso de "já paguei".
import { NextResponse } from "next/server";
import { getDB, newId } from "@/lib/db";
import { fail, ok, owner } from "@/lib/http";
import { empresa, isLocked } from "@/lib/empresa";
import { isPlan, PLANS, planState } from "@/lib/plans";
import { cityFrom, pixPayload } from "@/lib/pix";

export async function GET() {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const db = await getDB();
  const e = await empresa();
  return ok({
    state: planState(r),
    locked: await isLocked(r),
    canPay: !!e.pix_key,
    contact: { whatsapp: e.whatsapp, email: e.email },
    payments: await db.query(`SELECT id, plan, amount_cents, code, status, created_at, informed_at, paid_at FROM plan_payments WHERE restaurant_id=$1 AND status<>'aberto' ORDER BY created_at DESC LIMIT 24`, [r.id]),
  });
}

/** Gera (ou reaproveita) a cobrança em Pix do plano. */
export async function POST(req: Request) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const b = await req.json().catch(() => ({}));
  if (!isPlan(b.plan)) return fail("Escolha um plano.");
  const e = await empresa(true);
  if (!e.pix_key) return fail("O pagamento pelo painel ainda não foi ligado. Fale com o suporte.", 503);
  const db = await getDB();
  const amount = PLANS[b.plan as "essencial"].cents;
  const [waiting] = await db.query(`SELECT id FROM plan_payments WHERE restaurant_id=$1 AND status='informado'`, [r.id]);
  if (waiting) return fail("Já existe um pagamento seu em conferência. Aguarde a confirmação.", 409);
  let [p] = await db.query(`SELECT id, code FROM plan_payments WHERE restaurant_id=$1 AND plan=$2 AND amount_cents=$3 AND status='aberto' ORDER BY created_at DESC LIMIT 1`, [r.id, b.plan, amount]);
  if (!p) {
    const id = newId();
    p = { id, code: `VIS${id.replace(/-/g, "").slice(0, 10).toUpperCase()}` };
    await db.query(`INSERT INTO plan_payments (id, restaurant_id, restaurant_name, plan, amount_cents, code) VALUES ($1,$2,$3,$4,$5,$6)`, [p.id, r.id, r.name, b.plan, amount, p.code]);
  }
  return ok({ id: p.id, code: p.code, amount, pix: pixPayload({ key: e.pix_key, name: e.pix_name || "VISATTO", city: e.pix_city || cityFrom(""), amountCents: amount, txid: p.code }), receiver: e.pix_name });
}

/** "Já paguei": a administração confere no banco e libera. */
export async function PUT(req: Request) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const b = await req.json().catch(() => ({}));
  const db = await getDB();
  const rows = await db.query(`UPDATE plan_payments SET status='informado', informed_at=NOW() WHERE id=$1 AND restaurant_id=$2 AND status='aberto' RETURNING id`, [String(b.id || ""), r.id]);
  return rows.length ? ok({ ok: true }) : fail("Cobrança não encontrada.", 404);
}
