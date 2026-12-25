import { getDB } from "@/lib/db";
import { ok, fail } from "@/lib/http";
import { loadMenu, restaurantBySlug } from "@/lib/menu";
import { categoryKind } from "@/lib/sell";
import { basePrice } from "@/lib/options";
import { estimateMinutes } from "@/lib/eta";
import { readLoyalty, stampsOf } from "@/lib/loyalty";
import { cityFrom, pixPayload } from "@/lib/pix";
import { lerInterface } from "@/lib/interfaces";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await ctx.params;
  const r = await restaurantBySlug(slug);
  if (!r) return fail("Restaurante não encontrado.", 404);
  const db = await getDB();
  const [order] = await db.query(
    `SELECT id, number, channel, table_label, status, subtotal_cents, delivery_fee_cents, total_cents, coupon_code, discount_cents, created_at, updated_at,
            payment, change_for_cents, customer_phone, pickup, address, zone
       FROM orders WHERE id=$1 AND restaurant_id=$2`,
    [id, r.id]
  );
  if (!order) return fail("Pedido não encontrado.", 404);
  const items = await db.query(
    `SELECT oi.item_id, oi.half_id, oi.name, oi.qty, oi.notes, oi.options, oi.price_cents,
            CASE WHEN i.photo_mode='none' OR i.image LIKE 'data:%' THEN '' ELSE COALESCE(i.image,'') END AS image,
            (COALESCE(i.model_published,false) AND i.model_status='pronto' AND COALESCE(oi.half_id,'')='') AS has3d
       FROM order_items oi LEFT JOIN items i ON i.id=oi.item_id WHERE oi.order_id=$1`, [id]);
  const [fb] = await db.query<{ stars: number }>(`SELECT stars FROM feedback WHERE order_id=$1`, [id]);
  const { customer_phone: phone, ...pub } = order;
  const eta = ["novo", "preparo"].includes(order.status) ? await estimateMinutes(r.id, order.channel === "delivery" && !order.pickup ? "delivery" : "mesa", order.created_at) : null;
  const l = readLoyalty(r.loyalty);
  const loyalty = l.on && phone ? { ...(await stampsOf(r.id, phone, l)), goal: l.goal, reward: l.reward } : null;
  // Pix copia e cola com o valor exato do pedido (o cliente cola no app do banco)
  const pixCode =
    order.payment === "pix" && r.pix_key && order.status !== "cancelado"
      ? pixPayload({ key: r.pix_key, name: r.pix_name || r.name, city: r.pix_city || cityFrom(r.address || ""), amountCents: order.total_cents, txid: `PEDIDO${order.number}` })
      : "";
  // já comeu e não pediu doce: sugere sobremesa ou café na própria tela do pedido
  let after: { id: string; name: string; image: string; price_cents: number }[] = [];
  if (order.channel === "mesa" && order.status === "entregue" && r.accepting_orders !== false) {
    const { categories, items: menu } = await loadMenu(r.id);
    const kind = new Map(categories.map((c) => [c.id, categoryKind(c.name)]));
    const sweet = menu.filter((i) => kind.get(i.category_id ?? "") === "sobremesa");
    const had = new Set(items.map((i) => i.item_id));
    if (!sweet.some((i) => had.has(i.id)))
      after = sweet
        .filter((i) => i.available)
        .sort((a, b) => Number(!!b.promote) - Number(!!a.promote) || Number(!!b.model_published) - Number(!!a.model_published))
        .slice(0, 3)
        .map((i) => ({ id: i.id, name: i.name, image: i.photo_mode === "none" ? "" : i.image, price_cents: basePrice(i) }));
  }
  // pratos com 3D que já chegaram: pergunta se vieram iguais
  const iguais = order.status === "entregue" && r.match_on !== false
    ? await db.query<{ id: string; name: string; same: boolean | null }>(
        `SELECT DISTINCT i.id, i.name, k.same FROM order_items oi JOIN items i ON i.id=oi.item_id LEFT JOIN dish_checks k ON k.order_id=oi.order_id AND k.item_id=i.id
          WHERE oi.order_id=$1 AND COALESCE(oi.half_id,'')='' AND i.model_published AND i.model_status='pronto' ORDER BY i.name LIMIT 6`, [id])
    : [];
  return ok({
    after,
    iguais,
    order: { ...pub, items, stars: fb?.stars ?? 0 },
    eta,
    loyalty,
    restaurant: {
      name: r.name,
      whatsapp: r.whatsapp,
      primary_color: r.primary_color,
      pix_key: order.payment === "pix" ? r.pix_key || "" : "",
      pix_code: pixCode,
      menu_theme: r.menu_theme || "claro",
      menu_style: r.menu_style || "moderno",
      menu_ui: lerInterface(r.menu_ui),
      brand2: r.brand2 || "",
      logo_url: r.logo_url || "",
      cover_url: r.cover_url || "",
      pix_name: order.payment === "pix" ? r.pix_name || r.name : "",
      address: order.pickup ? r.address || "" : "",
      pickup_eta: order.pickup ? r.pickup_eta || "" : "",
      delivery_eta: order.channel === "delivery" && !order.pickup ? r.delivery_eta || "" : "",
      google_review_url: r.google_review_url || "",
    },
  });
}
