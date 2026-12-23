import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { fail, ok, owner } from "@/lib/http";
import { newLink } from "@/lib/pessoas";

type Ctx = { params: Promise<{ id: string }> };

// link novo (o aparelho antigo sai na hora), bloquear ou liberar
export async function PUT(req: Request, ctx: Ctx) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const { id } = await ctx.params;
  const b = await req.json().catch(() => ({}));
  const db = await getDB();
  const link = b.action === "link";
  const rows = await db.query(
    `UPDATE staff SET active=$3, version=version+1, link_hash='' WHERE id=$1 AND restaurant_id=$2 RETURNING id`,
    [id, r.id, link || b.active === true]
  );
  if (!rows.length) return fail("Acesso não encontrado.", 404);
  return ok({ ok: true, link: link ? await newLink(id, r.id, req) : undefined });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const { id } = await ctx.params;
  await (await getDB()).query(`DELETE FROM staff WHERE id=$1 AND restaurant_id=$2`, [id, r.id]);
  return ok({ ok: true });
}
