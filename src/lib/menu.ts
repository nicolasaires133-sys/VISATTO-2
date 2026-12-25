import { readMode, offeredPayMethods, readZones } from "@/lib/delivery";
import { getDB } from "./db";
import { planState } from "./plans";
import { isLocked } from "./empresa";
import type { Category, MenuItem } from "./format";
import { normalizeOptions, normalizePromo } from "./options";
import { lerDias, servidoHoje } from "./dias";
import { lerPinos } from "./pinos";
import { lerInterface } from "./interfaces";
import { lerSuperficie } from "./superficie";
import { lerReserva } from "./reservas";

export async function loadMenu(restaurantId: string, opts: { withImages?: boolean; raw?: boolean } = {}) {
  const db = await getDB();
  const categories = await db.query<Category>(
    `SELECT id, name, position, translations, icon, COALESCE(half, FALSE) AS half FROM categories WHERE restaurant_id = $1 ORDER BY position, name`,
    [restaurantId]
  );
  const items = await db.query<MenuItem>(
    `SELECT id, category_id, name, description, price_cents, ${opts.withImages === false ? "''" : "image"} AS image,
            serves, tags, available, featured, position,
            model_status, model_glb_url, model_usdz_url, model_width_cm, model_dims, model_progress,
            model_published, model_error, allergens, allergens_known, pairs, promote, substitute_id, dayparts,
            cost_cents, translations, options, promo, caption, photo_mode, stock, week_days, model_pins
       FROM items WHERE restaurant_id = $1 ORDER BY position, name`,
    [restaurantId]
  );
  const json = (v: any, fallback: any) => {
    if (typeof v === "string") {
      try {
        return JSON.parse(v);
      } catch {
        return fallback;
      }
    }
    return v ?? fallback;
  };
  const ids = new Set(items.map((i) => i.id));
  for (const i of items) {
    i.tags = json(i.tags, []);
    if (!Array.isArray(i.tags)) i.tags = [];
    (i as any).model_dims = json((i as any).model_dims, null);
    i.allergens = (json(i.allergens, []) as string[]).filter((a) => typeof a === "string");
    i.pairs = (json(i.pairs, []) as string[]).filter((id) => ids.has(id) && id !== i.id);
    i.dayparts = json(i.dayparts, []);
    i.translations = json(i.translations, {});
    i.cost_cents = Number(i.cost_cents) || 0;
    if (i.substitute_id && !ids.has(i.substitute_id)) i.substitute_id = "";
    i.options = normalizeOptions(i.options);
    i.promo = normalizePromo(i.promo);
    i.week_days = lerDias(i.week_days);
    i.model_pins = lerPinos(i.model_pins);
    // prato de dia certo (ex.: feijoada aos sábados): fora do dia, o cliente vê quando tem
    i.off_day = !servidoHoje(i.week_days);
    if (!opts.raw && i.off_day) i.available = false;
    // acabou a quantidade de hoje: esgotado para o cliente (o painel usa "raw" para não confundir com o botão do dono)
    if (!opts.raw && i.stock != null && i.stock <= 0) i.available = false;
  }
  for (const c of categories) c.translations = json(c.translations, {});
  return { categories, items };
}

export async function restaurantBySlug(slug: string) {
  const db = await getDB();
  const rows = await db.query(
    `SELECT id, slug, name, primary_color, whatsapp, address, delivery_enabled, dine_in_enabled,
            delivery_fee_cents, min_order_cents, ai_name, ai_tone, ai_instructions, accepting_orders, pix_key,
            google_review_url, languages, ai_preset, service_pct, loyalty, hours,
            logo_url, cover_url, pickup_enabled, pickup_eta, delivery_eta, delivery_mode, delivery_zones,
            free_delivery_cents, pix_name, pix_city, pay_methods, menu_theme, surface, menu_style, booking, match_on, menu_ui, brand2, plan, trial_ends_at, paid_until
       FROM restaurants WHERE slug = $1`,
    [slug]
  );
  const r = rows[0];
  if (!r) return null;
  // fidelidade e convite do Google fazem parte do Profissional (no teste, tudo fica liberado)
  if (!planState(r).pro) {
    r.loyalty = {};
    r.google_review_url = "";
  }
  return r;
}

/** Wi-Fi da casa: só para a página aberta pelo QR da mesa (não vai na versão pública do cardápio). */
export async function wifiOf(slug: string): Promise<{ name: string; pass: string } | null> {
  const db = await getDB();
  const [r] = await db.query<{ wifi_name: string; wifi_pass: string }>(`SELECT wifi_name, wifi_pass FROM restaurants WHERE slug=$1`, [slug]);
  return r?.wifi_name ? { name: r.wifi_name, pass: r.wifi_pass || "" } : null;
}

/** Pratos que saem juntos nos pedidos dos últimos 120 dias (guardado por 10 minutos). */
const boughtCache = new Map<string, { at: number; map: Map<string, string[]> }>();
export async function boughtTogether(restaurantId: string): Promise<Map<string, string[]>> {
  const hit = boughtCache.get(restaurantId);
  if (hit && Date.now() - hit.at < 600_000) return hit.map;
  const db = await getDB();
  const rows = await db
    .query<{ x: string; y: string; n: number }>(
      `SELECT a.item_id AS x, b.item_id AS y, COUNT(DISTINCT a.order_id)::int AS n
         FROM order_items a
         JOIN order_items b ON b.order_id = a.order_id AND b.item_id <> a.item_id
         JOIN orders o ON o.id = a.order_id
        WHERE o.restaurant_id = $1 AND o.status <> 'cancelado' AND o.created_at > NOW() - INTERVAL '120 days'
          AND a.item_id IS NOT NULL AND b.item_id IS NOT NULL
        GROUP BY a.item_id, b.item_id
       HAVING COUNT(DISTINCT a.order_id) >= 2
        ORDER BY n DESC
        LIMIT 3000`,
      [restaurantId]
    )
    .catch(() => []);
  const map = new Map<string, string[]>();
  for (const r of rows) {
    const list = map.get(r.x) ?? [];
    if (list.length < 5) list.push(r.y);
    map.set(r.x, list);
  }
  boughtCache.set(restaurantId, { at: Date.now(), map });
  return map;
}

/** Os 3 pratos mais pedidos nos últimos 30 dias (pelo menos 5 unidades), guardado por 10 minutos. */
const popularCache = new Map<string, { at: number; set: Set<string> }>();
export async function popularItems(restaurantId: string): Promise<Set<string>> {
  const hit = popularCache.get(restaurantId);
  if (hit && Date.now() - hit.at < 600_000) return hit.set;
  const db = await getDB();
  const rows = await db
    .query<{ item_id: string }>(
      `SELECT oi.item_id FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE o.restaurant_id = $1 AND o.status <> 'cancelado' AND o.created_at > NOW() - INTERVAL '30 days' AND oi.item_id IS NOT NULL
        GROUP BY oi.item_id HAVING SUM(oi.qty) >= 5 ORDER BY SUM(oi.qty) DESC LIMIT 3`,
      [restaurantId]
    )
    .catch(() => []);
  const set = new Set(rows.map((r) => r.item_id));
  popularCache.set(restaurantId, { at: Date.now(), set });
  return set;
}

/** Versão pública do cardápio: só expõe o 3D de pratos com modelo publicado. */
/** Pratos com 3D da mesma parte do cardápio, mas de outro tamanho: dá para comparar lado a lado (o cliente não recebe as medidas). */
function outrosTamanhos(items: MenuItem[]) {
  const w = (i: MenuItem) => (i.model_published && i.model_status === "pronto" && i.available ? Math.max(i.model_dims?.w ?? 0, i.model_dims?.d ?? 0) : 0);
  return new Map(items.map((i) => [i.id, w(i) ? items.filter((o) => o.id !== i.id && o.category_id && o.category_id === i.category_id && w(o) && Math.abs(w(o) - w(i)) / Math.max(w(o), w(i)) > 0.12).sort((a, b) => nomeIgual(b, i) - nomeIgual(a, i)).slice(0, 4).map((o) => o.id) : []]));
}
const nomeIgual = (a: MenuItem, b: MenuItem) => { const s = new Set(b.name.toLowerCase().split(/\s+/)); return a.name.toLowerCase().split(/\s+/).filter((x) => s.has(x)).length; };

export function publicItems(items: MenuItem[], bought?: Map<string, string[]>, popular?: Set<string>, iguais?: Map<string, { pct: number; n: number }>) {
  const tam = outrosTamanhos(items);
  return items.map((i) => {
    const has3d = i.model_published && i.model_status === "pronto" && !!i.model_glb_url;
    return {
      id: i.id,
      category_id: i.category_id,
      name: i.name,
      description: i.description,
      caption: i.caption || "",
      price_cents: i.price_cents,
      // o dono escolheu "sem foto": o cliente não vê foto nem desenho
      image: i.photo_mode === "none" ? "" : i.image,
      photo_mode: i.photo_mode === "none" ? "none" : "auto",
      serves: i.serves,
      tags: i.tags,
      available: i.available,
      // perto de acabar: mostra quantos restam (só quando o restaurante controla a quantidade)
      left: i.available && i.stock != null && i.stock <= 5 ? i.stock : null,
      featured: i.featured,
      position: i.position,
      allergens: i.allergens ?? [],
      allergens_known: Boolean(i.allergens_known),
      pairs: i.pairs ?? [],
      promote: Boolean(i.promote),
      substitute_id: i.substitute_id || "",
      dayparts: i.dayparts ?? [],
      translations: i.translations ?? {},
      bought: bought?.get(i.id) ?? [],
      options: i.options ?? [],
      promo: i.promo ?? null,
      popular: popular?.has(i.id) ?? false,
      week_days: i.week_days ?? [],
      off_day: Boolean(i.off_day),
      sizes: tam.get(i.id) ?? [],
      match: has3d ? iguais?.get(i.id) ?? null : null,
      // as medidas (cm) ficam só no painel: o cliente vê o prato em tamanho real, sem números
      model: has3d ? { glb: i.model_glb_url, usdz: i.model_usdz_url || "", dims: null, pins: i.model_pins ?? [] } : null,
    };
  });
}

/** Tudo que o cardápio público precisa (usado pela página e pela API). */
/** Quantos clientes disseram que o prato chegou igual ao 3D. Só vale com 10 respostas ou mais no último ano. */
async function iguaisAo3d(rid: string) {
  const db = await getDB();
  const rows = await db.query<{ item_id: string; n: number; s: number }>(
    `SELECT item_id, COUNT(*)::int AS n, COUNT(*) FILTER (WHERE same)::int AS s FROM dish_checks
      WHERE restaurant_id=$1 AND created_at > NOW() - INTERVAL '365 days' GROUP BY item_id HAVING COUNT(*) >= 10`, [rid]);
  return new Map(rows.map((x) => [x.item_id, { pct: Math.floor((x.s / x.n) * 100), n: x.n }]));
}

export async function publicMenu(slug: string) {
  const r = await restaurantBySlug(slug);
  if (!r) return null;
  let { categories, items } = await loadMenu(r.id);
  if (items.some((i) => typeof i.image === "string" && i.image.startsWith("data:"))) {
    const { migrateInlineImages } = await import("./images");
    await migrateInlineImages(r.id);
    ({ categories, items } = await loadMenu(r.id));
  }
  const { id: _id, ai_tone: _t, ai_instructions: _i, ai_preset: _p, plan: _pl, trial_ends_at: _te, paid_until: _pu, ...pub } = r;
  if (await isLocked(r)) pub.accepting_orders = false;
  pub.languages = Array.isArray(pub.languages) ? pub.languages : JSON.parse(pub.languages || "[]");
  const { readLoyalty } = await import("./loyalty");
  pub.loyalty = readLoyalty(pub.loyalty);
  const { readHours } = await import("./hours");
  pub.hours = readHours(pub.hours);
  pub.delivery_zones = readZones(pub.delivery_zones);
  pub.delivery_mode = readMode(pub.delivery_mode);
  pub.surface = lerSuperficie(pub.surface);
  pub.menu_ui = lerInterface(pub.menu_ui);
  const bk = lerReserva(pub.booking);
  pub.booking = pub.accepting_orders === false && (await isLocked(r)) ? { ...bk, on: false } : bk;
  pub.pay_methods = offeredPayMethods(pub.pay_methods, pub.pix_key);
  // a chave Pix pode ser o CPF do dono: só vai para quem fez um pedido com Pix, nunca no cardápio aberto
  delete pub.pix_key;
  delete pub.pix_name;
  delete pub.pix_city;
  const { waiterEnabled } = await import("./ai");
  const db = await getDB();
  const [iguais, bought, popular, cup] = await Promise.all([
    r.match_on === false ? new Map<string, { pct: number; n: number }>() : iguaisAo3d(r.id),
    boughtTogether(r.id),
    popularItems(r.id),
    r.delivery_enabled || r.pickup_enabled
      ? db.query(`SELECT 1 FROM coupons WHERE restaurant_id=$1 AND active AND (expires_on IS NULL OR expires_on >= (NOW() AT TIME ZONE 'America/Sao_Paulo')::date) LIMIT 1`, [r.id]).catch(() => [])
      : [],
  ]);
  // só diz que existe cupom; os códigos nunca vão no cardápio
  pub.has_coupons = cup.length > 0;
  const { categoryIcon } = await import("./catIcons");
  return { restaurant: pub, categories: categories.map((c) => ({ ...c, icon: categoryIcon(c.name, c.icon) })), items: publicItems(items, bought, popular, iguais), waiter: waiterEnabled() };
}
