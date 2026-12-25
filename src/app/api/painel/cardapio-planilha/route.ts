// O cardápio inteiro em planilha (CSV, abre no Excel e no Google Planilhas).
import { NextResponse } from "next/server";
import { owner } from "@/lib/http";
import { loadMenu } from "@/lib/menu";
import { nomesDosDias } from "@/lib/dias";
import { allergenLabel } from "@/lib/sell";

export async function GET() {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const { categories, items } = await loadMenu(r.id, { raw: true });
  // texto que começa com = + - @ viraria fórmula no Excel
  const esc = (v: unknown) => { const s = String(v ?? "").replace(/\s+/g, " "); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
  const money = (c?: number) => ((c || 0) / 100).toFixed(2).replace(".", ",");
  const cat = new Map(categories.map((c) => [c.id, c.name]));
  const ordem = new Map(categories.map((c, i) => [c.id, i]));
  const list = [...items].sort((a, b) => (ordem.get(a.category_id ?? "") ?? 999) - (ordem.get(b.category_id ?? "") ?? 999));
  const head = "Categoria;Prato;Legenda;Descrição;Preço (R$);Preço na promoção (R$);Custo (R$);Serve;Etiquetas;Alergênicos;Dias;Disponível;Destaque;Com 3D";
  const body = list.map((i) =>
    [esc(cat.get(i.category_id ?? "") ?? "Sem categoria"), esc(i.name), esc(i.caption), esc(i.description), money(i.price_cents), i.promo ? money(i.promo.price_cents) : "", i.cost_cents ? money(i.cost_cents) : "", i.serves,
      esc((i.tags ?? []).join(", ")), esc((i.allergens ?? []).map((a) => allergenLabel(a, "pt")).join(", ")), esc(i.week_days?.length ? nomesDosDias(i.week_days) : "todos"), i.available ? "Sim" : "Não", i.featured ? "Sim" : "Não", i.model_status === "pronto" && i.model_published ? "Sim" : "Não"].join(";")
  );
  return new NextResponse("\ufeff" + [head, ...body].join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="cardapio-${r.slug}.csv"`, "Cache-Control": "no-store" },
  });
}
