import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { ok, fail } from "@/lib/http";
import { actor } from "@/lib/actor";
import { demoDims, demoFile } from "@/lib/demoModels";
import { getItemModel, processAndStore } from "@/lib/modelPipeline";
import { escalarPinos, PINOS } from "@/lib/pinos";
import { PRATOS } from "@/lib/pratosDemo";
import { deleteIfUnused, readPublic } from "@/lib/storage";

export const maxDuration = 60;

// Administração: põe um prato pronto da biblioteca 3D no prato do restaurante, na largura pedida
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (req.headers.get("x-equipe") !== "1") return fail("A biblioteca 3D é da equipe da Visatto.", 403);
  const a = await actor(req, id);
  if (a instanceof NextResponse) return a;
  const row = await getItemModel(a.restaurantId, id);
  if (!row) return fail("Prato não encontrado.", 404);
  if (row.model_status === "gerando" || row.model_status === "processando") return fail("Espere a geração em andamento terminar.");
  const b = await req.json().catch(() => ({}));
  const p = Object.hasOwn(PRATOS, String(b.prato)) ? PRATOS[String(b.prato)] : null;
  if (!p) return fail("Escolha um prato da biblioteca.");
  const dims = demoDims(p.file);
  const width = b.width_cm ? Number(String(b.width_cm).replace(",", ".")) : dims.w;
  if (!(width >= 3 && width <= 150)) return fail("Informe a largura entre 3 e 150 cm.");
  const glb = demoFile(p.file, "glb");
  const db = await getDB();
  try {
    if (Math.abs(width - dims.w) > 0.4) {
      await processAndStore(row, await readPublic(glb, req.url), glb, width);
    } else {
      // mesmo tamanho: usa o arquivo da biblioteca, que já tem a versão do iPhone e a versão leve
      await db.query(
        `UPDATE items SET model_status='revisar', model_glb_url=$2, model_usdz_url=$3, model_src_url='', model_width_cm=$4, model_dims=$5::jsonb,
                model_error='', model_progress=100, model_published=FALSE, model_updated_at=NOW() WHERE id=$1`,
        [id, glb, demoFile(p.file, "usdz"), dims.w, JSON.stringify(dims)]
      );
      await Promise.all([deleteIfUnused(row.model_glb_url), deleteIfUnused(row.model_usdz_url), deleteIfUnused(row.model_src_url)]);
    }
    await db.query(`UPDATE items SET model_pins=$2::jsonb WHERE id=$1`, [id, JSON.stringify(escalarPinos(PINOS[p.file] ?? [], width / dims.w))]);
    // prato sem foto ganha a imagem do 3D (sai junto se o 3D for tirado)
    await db.query(
      `UPDATE items SET model_source='biblioteca', image=CASE WHEN COALESCE(image,'')='' AND COALESCE(photo_mode,'auto')<>'none' THEN $2 ELSE image END WHERE id=$1`,
      [id, demoFile(p.file, "jpg")]
    );
    return ok({ ok: true });
  } catch (e: any) {
    return fail(e?.message || "Não foi possível usar este prato.", 500);
  }
}
