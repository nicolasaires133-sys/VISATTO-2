// Pizza meio a meio: quem combina com quem, o nome do pedido e o preço (sempre a média, que é o que os Procons orientam).
import { basePrice, priceWith, type OptionGroup, type Picks, type Promo } from "./options";

type P = { id: string; name: string; category_id: string | null; serves: number; price_cents: number; promo?: Promo; options?: OptionGroup[]; available: boolean };
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Mesmo tamanho = mesma categoria, com meio a meio ligado, e que serve o mesmo número de pessoas. */
export const podeMeio = (a: P, b: P, half: boolean) => half && a.id !== b.id && !!a.category_id && a.category_id === b.category_id && a.serves === b.serves && b.available;

/** Preço de cada metade: a base e as escolhas obrigatórias (tamanho) entram na média; os adicionais (borda) entram inteiros. */
export function precoMeio(a: P, b: P, picks: Picks | undefined, at?: Date): ReturnType<typeof priceWith> {
  const pa = priceWith(a, picks, at);
  if (!pa.ok) return pa;
  const need = (x: P) => (x.options ?? []).filter((g) => g.min > 0);
  let reqA = 0, reqB = 0;
  for (const g of need(a)) reqA += g.choices.filter((c) => pa.picks[g.id]?.includes(c.id)).reduce((s, c) => s + c.price_cents, 0);
  for (const g of need(b)) {
    const ga = need(a).find((x) => norm(x.name) === norm(g.name));
    const names = (ga?.choices ?? []).filter((c) => pa.picks[ga!.id]?.includes(c.id)).map((c) => norm(c.name));
    const got = g.choices.filter((c) => names.includes(norm(c.name)));
    if (got.length < g.min) return { ok: false, error: `${b.name} não tem essa opção para fazer meio a meio. Escolha outro sabor.` };
    reqB += got.reduce((s, c) => s + c.price_cents, 0);
  }
  const extras = pa.unit - basePrice(a, at) - reqA;
  // metade de centavo: arredonda a favor do cliente
  return { ...pa, unit: Math.floor((basePrice(a, at) + reqA + basePrice(b, at) + reqB) / 2) + extras };
}

/** "Pizza Calabresa Grande" + "Pizza Portuguesa Grande" → "Pizza Grande meio a meio: Calabresa / Portuguesa". */
export function nomeMeio(a: string, b: string) {
  const x = a.split(/\s+/), y = b.split(/\s+/);
  const max = Math.min(x.length, y.length) - 1;
  let i = 0, j = 0;
  while (i < max && norm(x[i]) === norm(y[i])) i++;
  while (j < max - i && norm(x[x.length - 1 - j]) === norm(y[y.length - 1 - j])) j++;
  // "Pizza de Brigadeiro": o "de" não faz parte do nome comum nem abre o sabor
  const mid = (w: string[]) => w.slice(i, w.length - j).join(" ").replace(/^(de|da|do)\s+/i, "");
  const comum = [...x.slice(0, i), ...x.slice(x.length - j)].join(" ");
  return `${comum ? `${comum} meio a meio` : "Meio a meio"}: ${mid(x)} / ${mid(y)}`.slice(0, 160);
}
