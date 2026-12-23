import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { crew, ok } from "@/lib/http";

// Pausar ou voltar a receber pedidos pelo celular (dono e caixa)
export async function PUT(req: Request) {
  const c = await crew("caixa");
  if (c instanceof NextResponse) return c;
  const b = await req.json().catch(() => ({}));
  await (await getDB()).query(`UPDATE restaurants SET accepting_orders=$2 WHERE id=$1`, [c.r.id, b.accepting === true]);
  return ok({ ok: true });
}
