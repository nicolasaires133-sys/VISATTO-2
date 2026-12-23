// Lê um cardápio colado como texto (do WhatsApp, Word, site) ou uma planilha CSV, sem IA e sem custo.
// Linha com preço no fim é prato; linha sem preço é categoria ou a descrição do prato de cima.
import { toCents } from "./dinheiro";

export type ReadItem = { name: string; description: string; price_cents: number; serves: number; tags: string[] };
export type ReadMenu = { categories: { name: string; items: ReadItem[] }[] };

const SEP = "[\\s.…·:|=_*–—-]";
// "R$ 45", "45,90", "1.200,00"; número inteiro sozinho só vale como preço depois de um separador ("Pizza - 45")
const PRICE = new RegExp(`^(.*?)(?:${SEP}*r\\$\\s*(\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)|${SEP}+(\\d{1,3}(?:\\.\\d{3})+,\\d{2}|\\d+[.,]\\d{2})|\\s*(?:[-–—|:=…]|\\.{2,}|\\t)\\s*(\\d{1,4}))\\s*(?:reais)?[\\s*_.;]*$`, "i");
const tidy = (s: string) => s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").replace(/^[\s•●▪◦*_#>+·–—-]+|[\s*_:;|–—-]+$/g, "").replace(/\*+/g, "").replace(/\s+/g, " ").trim();
/** "PIZZAS DOCES" vira "Pizzas doces"; o que já está em minúsculas fica como veio. */
const calm = (s: string) => (s.length > 3 && s === s.toUpperCase() && /[A-ZÀ-Ý]/.test(s) ? s[0] + s.slice(1).toLowerCase() : s);
const item = (name: string, description: string, cents: number): ReadItem => ({ name: calm(name).slice(0, 100), description: description.slice(0, 500), price_cents: cents, serves: 1, tags: [] });

export function readMenuText(raw: string): ReadMenu {
  const text = raw.replace(/\r/g, "").replace(/^\uFEFF/, "").slice(0, 200_000);
  const all = text.split("\n").filter((l) => l.trim());
  const table = readTable(all);
  if (table) return table;
  const lines = joinLoosePrices(all);

  const cats: ReadMenu["categories"] = [];
  let last: ReadItem | null = null;
  const cat = (name: string) => {
    const old = cats.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (old) return old;
    cats.push({ name, items: [] });
    return cats[cats.length - 1];
  };
  let cur: ReadMenu["categories"][number] | null = null;
  lines.forEach((line, i) => {
    const m = line.trim().match(PRICE);
    const cents = m ? toCents(m[2] ?? m[3] ?? m[4]) : 0;
    const head = m ? tidy(m[1]) : "";
    if (m && head && cents > 0) {
      // "Nome - descrição" ou "Nome (descrição)" na mesma linha
      const cut = head.match(/^(.{2,60}?)\s+[-–—|]\s+(.{3,})$/) || head.match(/^(.{2,60}?)\s*:\s+(.{3,})$/) || head.match(/^(.{2,60}?)\s*\(([^)]{12,})\)$/);
      last = item(tidy(cut ? cut[1] : head), cut ? tidy(cut[2]) : "", cents);
      (cur ??= cat("Cardápio")).items.push(last);
      return;
    }
    const t = tidy(line);
    if (!t) return;
    const nextHasPrice = i + 1 < lines.length && PRICE.test(lines[i + 1].trim());
    const looksTitle = /^[*#_]/.test(line.trim()) || /:\s*[*_]*$/.test(line) || (t === t.toUpperCase() && /[A-ZÀ-Ý]/.test(t)) || (t.length <= 28 && !/[,.]/.test(t));
    // descrição: vem logo abaixo do prato, é mais longa ou tem vírgulas
    if (last && !last.description && !looksTitle) { last.description = t.slice(0, 500); return; }
    if (looksTitle && t.length <= 60 && (nextHasPrice || i + 1 < lines.length)) { cur = cat(calm(t).slice(0, 60)); last = null; return; }
    if (last && !last.description) last.description = t.slice(0, 500);
  });
  return { categories: cats.filter((c) => c.items.length) };
}

/** Preço sozinho na linha de baixo (comum ao copiar de aplicativos): junta com o nome do prato. */
function joinLoosePrices(lines: string[]) {
  const out: string[] = [];
  let from = 0; // onde começam as linhas ainda sem preço
  for (const l of lines) {
    const only = l.trim().match(/^r\$\s*(\d[\d.]*(?:,\d{1,2})?|\d+\.\d{2})$/i) || l.trim().match(/^(\d+[.,]\d{2})$/);
    if (!only || out.length <= from) {
      out.push(l);
      if (PRICE.test(l.trim())) from = out.length;
      continue;
    }
    const long = out[out.length - 1].trim();
    const desc = out.length - from >= 2 && (long.length > 35 || /,/.test(long)) ? out.pop()! : "";
    out.push(`${tidy(out.pop()!)} R$ ${only[1]}`);
    if (desc) out.push(desc);
    from = out.length;
  }
  return out;
}

/** Planilha: colunas separadas por ; , ou tab, com ou sem cabeçalho (categoria, nome, descrição, preço em qualquer ordem). */
function readTable(lines: string[]): ReadMenu | null {
  if (lines.length < 2) return null;
  const sep = ["\t", ";", ","].find((s) => {
    const n = lines.slice(0, 20).map((l) => split(l, s).length);
    return n[0] >= 2 && n.every((x) => x === n[0]) && (s !== "," || /pre[cç]o|valor|price/i.test(lines[0]));
  });
  if (!sep) return null;
  const rows = lines.map((l) => split(l, sep).map((c) => c.trim()));
  const h = rows[0].map((c) => c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase());
  const find = (re: RegExp) => h.findIndex((c) => re.test(c));
  let price = find(/preco|valor|price/), name = find(/^nome|produto|prato|^item|titulo/), desc = find(/descri|ingredien|detalhe/), cat = find(/categ|grupo|secao|tipo/);
  const headed = price >= 0 && name >= 0;
  if (!headed) {
    const isPrice = (c: string) => /^(r\$\s*)?\d+([.,]\d{1,2})?$/i.test(c);
    price = rows[0].findIndex((_, k) => rows.every((r) => isPrice(r[k])));
    if (price < 0) return null;
    const others = rows[0].map((_, k) => k).filter((k) => k !== price);
    [cat, name, desc] = others.length >= 3 ? others : others.length === 2 ? [-1, others[0], others[1]] : [-1, others[0], -1];
  }
  const cats: ReadMenu["categories"] = [];
  for (const r of rows.slice(headed ? 1 : 0)) {
    if (!r[name]) continue;
    const cn = (cat >= 0 && r[cat]) || "Cardápio";
    let c = cats.find((x) => x.name.toLowerCase() === cn.toLowerCase());
    if (!c) cats.push((c = { name: cn.slice(0, 60), items: [] }));
    c.items.push(item(r[name], desc >= 0 ? r[desc] || "" : "", toCents(r[price] || "")));
  }
  return cats.length ? { categories: cats } : null;
}

function split(line: string, sep: string) {
  const out = [""];
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (q && line[i + 1] === '"') { out[out.length - 1] += '"'; i++; } else q = !q; }
    else if (c === sep && !q) out.push("");
    else out[out.length - 1] += c;
  }
  return out;
}
