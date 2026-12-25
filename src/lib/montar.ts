// "Monta para a mesa": sugere entrada, pratos, bebidas e sobremesa para o número de pessoas, só com pratos disponíveis.
// Regras simples e de graça (sem IA): usa quantas pessoas cada prato serve, os mais pedidos e os que a casa quer destacar.
import type { PublicItem } from "./format";
import { hasRequired } from "./options";
import { categoryKind, type Kind } from "./sell";

export type Line = { item: PublicItem; qty: number };
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** café e doce de cafeteria não entram no pedido da mesa */
const COFFEE = /\bcafe\b|cappuccin|capucin|espresso|expresso|latte|mocha|\bcha\b/;
const SWEET = /bolo|cheesecake|cookie|croissant|torta|doce/;
const ALCOHOL = /cerveja|chopp|chope|vinho|caipir|gin|vodka|whisk|cachaca|drink|spritz|aperol|sangria|espumante|dose/;

export function montarMesa(items: PublicItem[], categories: { id: string; name: string }[], people: number, seed: number, veg = false): Line[] {
  const kinds = new Map(categories.map((c) => [c.id, [categoryKind(c.name), /combo|promo/.test(plain(c.name))] as [Kind, boolean]]));
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280), s / 233280);
  const ok = items.filter((i) => i.available && !hasRequired(i.options) && (!veg || i.tags.some((t) => /^(vegetariano|vegano)$/.test(plain(t)))));
  const score = (i: PublicItem) => (i.popular ? 1.2 : 0) + (i.featured ? 0.7 : 0) + (i.promote ? 0.7 : 0) + (i.image ? 0.3 : 0) + rnd() * 2.4;
  const pool = (k: Kind) => ok.filter((i) => { const c = kinds.get(i.category_id ?? "") ?? ["principal", false]; return c[0] === k && !c[1] && !COFFEE.test(plain(i.name)) && !(k === "entrada" && SWEET.test(plain(i.name))) && !(k === "bebida" && ALCOHOL.test(plain(i.name))); }).map((i) => [score(i), i] as const).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  const out: Line[] = [];
  const fill = (list: PublicItem[], need: number, kindsMax: number) => {
    let left = need;
    const used = new Set<string>();
    while (left > 0 && list.length) {
      // o que cabe no que falta; se nada cabe, o menor
      // depois do primeiro, prefere a mesma parte do cardápio: a mesa combina
      const cat = out.find((l) => used.has(l.item.id))?.item.category_id;
      const free = list.filter((i) => !used.has(i.id)).sort((a, b) => Number(b.category_id === cat) - Number(a.category_id === cat));
      const next = used.size < kindsMax ? free.find((i) => Math.max(1, i.serves) <= left + (left > 2 ? 1 : 0)) ?? [...free].sort((a, b) => a.serves - b.serves)[0] : undefined;
      if (next) { used.add(next.id); out.push({ item: next, qty: 1 }); left -= Math.max(1, next.serves); continue; }
      const mine = out.filter((l) => used.has(l.item.id)).sort((a, b) => a.qty - b.qty || a.item.serves - b.item.serves)[0];
      if (!mine) break;
      mine.qty++; left -= Math.max(1, mine.item.serves);
    }
  };
  if (people >= 2) fill(pool("entrada"), Math.ceil(people / 3), 2);
  fill(pool("principal"), people, 4);
  fill(pool("bebida"), people, 3);
  if (people >= 2) fill(pool("sobremesa"), Math.ceil(people / 2), 2);
  return out;
}
