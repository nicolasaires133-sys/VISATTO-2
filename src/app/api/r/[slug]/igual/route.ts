// "O prato chegou igual ao 3D?" Só responde quem recebeu o prato, uma vez por prato de cada pedido.
import { getDB, newId } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { allow, clientIp } from "@/lib/limit";
import { restaurantBySlug } from "@/lib/menu";

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const b = await req.json().catch(() => ({}));
  if (typeof b.igual !== "boolean") return fail("Resposta inválida.");
  if (!(await allow(`igual:${clientIp(req)}`, 120, 3600))) return fail("Muitas respostas seguidas.", 429);
  const r = await restaurantBySlug(slug);
  if (!r || r.match_on === false) return fail("Não encontrado.", 404);
  const db = await getDB();
  const [x] = await db.query(
    `SELECT i.id FROM orders o JOIN order_items oi ON oi.order_id=o.id JOIN items i ON i.id=oi.item_id
      WHERE o.id=$1 AND o.restaurant_id=$2 AND o.status='entregue' AND oi.item_id=$3 AND i.model_published AND i.model_status='pronto' LIMIT 1`,
    [String(b.order ?? ""), r.id, String(b.item ?? "")]
  );
  if (!x) return fail("Só dá para responder depois que o prato chega.", 409);
  await db.query(
    `INSERT INTO dish_checks (id, restaurant_id, order_id, item_id, same) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (order_id, item_id) DO UPDATE SET same=EXCLUDED.same`,
    [newId(), r.id, String(b.order), x.id, b.igual]
  );
  return ok({ ok: true });
}
