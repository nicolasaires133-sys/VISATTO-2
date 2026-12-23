import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { fail, ok, owner } from "@/lib/http";

// liga ou desliga
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const { id } = await ctx.params;
  const b = await req.json().catch(() => ({}));
  const db = await getDB();
  const rows = await db.query(`UPDATE coupons SET active=$3 WHERE id=$1 AND restaurant_id=$2 RETURNING id`, [id, r.id, b.active === true]);
  return rows.length ? ok({ ok: true }) : fail("Cupom não encontrado.", 404);
}
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const { id } = await ctx.params;
  const db = await getDB();
  const rows = await db.query(`DELETE FROM coupons WHERE id=$1 AND restaurant_id=$2 RETURNING id`, [id, r.id]);
  return rows.length ? ok({ ok: true }) : fail("Cupom não encontrado.", 404);
}
