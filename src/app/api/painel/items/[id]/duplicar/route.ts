import { NextResponse } from "next/server";
import { getDB, newId } from "@/lib/db";
import { fail, ok, owner } from "@/lib/http";

// Copia o prato inteiro (foto, opções, alergênicos e 3D). A cópia entra logo abaixo e fica escondida até o dono conferir.
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const { id } = await ctx.params;
  const db = await getDB();
  const [src] = await db.query<{ name: string; position: number; model_status: string }>(`SELECT name, position, model_status FROM items WHERE id=$1 AND restaurant_id=$2`, [id, r.id]);
  if (!src) return fail("Prato não encontrado.", 404);
  const nid = newId();
  await db.query(`UPDATE items SET position = position + 1 WHERE restaurant_id=$1 AND position > $2`, [r.id, src.position]);
  const pronto = src.model_status === "pronto" || src.model_status === "revisar";
  await db.query(
    `INSERT INTO items SELECT (jsonb_populate_record(NULL::items, to_jsonb(i) || $3::jsonb)).* FROM items i WHERE i.id=$1 AND i.restaurant_id=$2`,
    [id, r.id, JSON.stringify({
      id: nid, name: `${src.name.slice(0, 91)} (cópia)`, position: src.position + 1, available: false, featured: false, model_task_id: "",
      ...(pronto ? {} : { model_status: "nenhum", model_glb_url: "", model_usdz_url: "", model_src_url: "", model_published: false, model_progress: 0, model_error: "" }),
    })]
  );
  return ok({ id: nid });
}
