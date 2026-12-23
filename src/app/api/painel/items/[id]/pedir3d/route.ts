import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { fail, ok, owner } from "@/lib/http";

// O dono pediu o 3D deste prato: fica na lista da equipe
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const { id } = await ctx.params;
  const db = await getDB();
  const rows = await db.query(`UPDATE items SET model_requested_at=COALESCE(model_requested_at, NOW()) WHERE id=$1 AND restaurant_id=$2 RETURNING id`, [id, r.id]);
  return rows.length ? ok({ ok: true }) : fail("Prato não encontrado.", 404);
}
