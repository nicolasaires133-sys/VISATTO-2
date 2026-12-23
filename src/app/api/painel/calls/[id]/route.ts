import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { crew, ok } from "@/lib/http";

// Marca o chamado da mesa como atendido
export async function PUT(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const c = await crew("garcom", "caixa");
  if (c instanceof NextResponse) return c;
  const r = c.r;
  const { id } = await ctx.params;
  await (await getDB()).query(`UPDATE calls SET status='atendido', done_at=NOW() WHERE id=$1 AND restaurant_id=$2`, [id, r.id]);
  return ok({ ok: true });
}
