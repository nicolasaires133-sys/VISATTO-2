"use client";
// Cardápio em papel (A4): sai pronto do cardápio digital, sempre com os preços de agora.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { api } from "@/lib/client";
import { brl, type Category, type PublicItem, type PublicRestaurant } from "@/lib/format";
import { basePrice } from "@/lib/options";
import { allergenLabel } from "@/lib/sell";
import Icon from "@/components/Icon";
import { usePainel } from "../ctx";
import { Notice, PageHead } from "../ui";

const SIZES = { normal: { label: "Normal", pt: 10.5 }, grande: { label: "Grande", pt: 13 }, enorme: { label: "Bem grande", pt: 16 } } as const;
type Opt = { desc: boolean; alerg: boolean; opcoes: boolean; qr: boolean; cols: 1 | 2; size: keyof typeof SIZES };

export default function Imprimir() {
  const { restaurant: r } = usePainel();
  const [menu, setMenu] = useState<{ restaurant: PublicRestaurant; categories: Category[]; items: PublicItem[] } | null>(null);
  const [err, setErr] = useState("");
  const [qr, setQr] = useState("");
  const [o, setO] = useState<Opt>({ desc: true, alerg: true, opcoes: true, qr: true, cols: 2, size: "normal" });
  const [skip, setSkip] = useState<string[]>([]);
  useEffect(() => {
    api(`/api/r/${r.slug}`).then(setMenu).catch((e) => setErr(e.message));
    QRCode.toString(`${window.location.origin}/r/${r.slug}`, { type: "svg", margin: 0, width: 120 }).then(setQr);
  }, [r.slug]);
  const groups = useMemo(() => {
    if (!menu) return [];
    const g = menu.categories.map((c) => ({ id: c.id, name: c.name, items: menu.items.filter((i) => i.category_id === c.id && i.available) }));
    const rest = menu.items.filter((i) => i.available && !menu.categories.some((c) => c.id === i.category_id));
    return [...g, { id: "outros", name: "Outros", items: rest }].filter((x) => x.items.length);
  }, [menu]);
  const check = (k: "desc" | "alerg" | "opcoes" | "qr", label: string) => (
    <label className="flex min-h-9 items-center gap-2.5 text-[14.5px]"><input type="checkbox" className="h-5 w-5 accent-[#172033]" checked={o[k]} onChange={(e) => setO({ ...o, [k]: e.target.checked })} /> {label}</label>
  );
  const soldOut = menu ? menu.items.filter((i) => !i.available).length : 0;

  return (
    <div>
      <PageHead title="Cardápio em papel" sub="Folha A4 pronta para imprimir, com os preços de agora. Para quem prefere papel ou está sem celular.">
        <button onClick={() => window.print()} disabled={!groups.length} className="btn-primary h-11"><Icon name="printer" size={17} /> Imprimir ou salvar em PDF</button>
      </PageHead>
      {err && <div className="mt-5"><Notice tone="error">{err}</Notice></div>}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)] print:mt-0 print:block">
        <div className="no-print card space-y-4 p-5">
          <div>
            <label className="label" htmlFor="i-size">Tamanho da letra</label>
            <select id="i-size" className="input" value={o.size} onChange={(e) => setO({ ...o, size: e.target.value as Opt["size"], cols: e.target.value === "enorme" ? 1 : o.cols })}>
              {Object.entries(SIZES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="i-cols">Colunas</label>
            <select id="i-cols" className="input" value={o.cols} onChange={(e) => setO({ ...o, cols: Number(e.target.value) as 1 | 2 })}><option value={1}>Uma</option><option value={2}>Duas</option></select>
          </div>
          <fieldset><legend className="label">Mostrar</legend>{check("desc", "Descrição")}{check("opcoes", "Tamanhos e adicionais")}{check("alerg", "Alérgenos")}{check("qr", "QR do cardápio digital")}</fieldset>
          <fieldset>
            <legend className="label">Categorias</legend>
            {groups.map((g) => (
              <label key={g.id} className="flex min-h-9 items-center gap-2.5 text-[14.5px]"><input type="checkbox" className="h-5 w-5 accent-[#172033]" checked={!skip.includes(g.id)} onChange={(e) => setSkip(e.target.checked ? skip.filter((x) => x !== g.id) : [...skip, g.id])} /> {g.name}</label>
            ))}
          </fieldset>
          {soldOut > 0 && <p className="text-[13px] text-black/60">{soldOut === 1 ? "1 prato esgotado ficou" : `${soldOut} pratos esgotados ficaram`} de fora.</p>}
          <p className="text-[13px] text-black/60">Mudou um preço? <Link href="/painel/cardapio" className="font-semibold underline">Ajuste no cardápio</Link> e imprima de novo.</p>
        </div>

        {/* a folha */}
        <article className="paper bg-white p-[clamp(18px,5vw,48px)] text-black shadow-sm ring-1 ring-black/10 print:p-0 print:shadow-none print:ring-0" style={{ fontSize: `${SIZES[o.size].pt}pt`, lineHeight: 1.35 }}>
          {!menu ? <div className="skeleton h-96 rounded-xl" aria-busy="true" /> : groups.length === 0 ? <p>Nenhum prato disponível no cardápio.</p> : (
            <>
              <header className="flex items-end justify-between gap-6 border-b-2 border-black pb-[0.8em]">
                <div className="min-w-0">
                  <h2 className="font-display font-extrabold leading-[1.05]" style={{ fontSize: "2.4em" }}>{r.name}</h2>
                  {r.address && <p className="mt-[0.4em]">{r.address}</p>}
                </div>
                {o.qr && qr && (
                  <div className="w-[7em] shrink-0 text-center" style={{ fontSize: "0.82em" }}>
                    <div className="mx-auto w-[6em] [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
                    <p className="mt-[0.4em] leading-tight">Veja os pratos no celular</p>
                  </div>
                )}
              </header>
              <div className={o.cols === 2 ? "sm:columns-2 sm:gap-[2.4em] print:columns-2 print:gap-[2.4em]" : ""}>
                {groups.filter((g) => !skip.includes(g.id)).map((g) => (
                  <section key={g.id} className="pt-[1.4em]">
                    <h3 className="break-after-avoid font-display font-extrabold" style={{ fontSize: "1.45em" }}>{g.name}</h3>
                    <ul>
                      {g.items.map((i) => {
                        const promo = basePrice(i) < i.price_cents;
                        return (
                          <li key={i.id} className="break-inside-avoid pt-[0.75em]">
                            <p className="flex items-baseline gap-[0.5em] font-bold"><span className="min-w-0">{i.name}</span><span aria-hidden className="mb-[0.2em] min-w-[1em] flex-1 border-b border-dotted border-black/50" /><span className="tnum shrink-0">{brl(i.price_cents)}</span></p>
                            {o.desc && i.description && <p>{i.description}</p>}
                            {promo && <p>Em promoção agora: {brl(basePrice(i))}</p>}
                            {o.opcoes && (i.options ?? []).map((x, k) => <p key={k}><b>{x.name}:</b> {x.choices.map((c) => `${c.name}${c.price_cents ? ` (+${brl(c.price_cents)})` : ""}`).join(", ")}</p>)}
                            {o.alerg && (i.allergens ?? []).length > 0 && <p><b>Contém:</b> {i.allergens!.map((a) => allergenLabel(a).toLowerCase()).join(", ")}</p>}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
              <footer className="mt-[1.8em] border-t border-black/40 pt-[0.6em]" style={{ fontSize: "0.85em" }}>
                {menu.restaurant.service_pct ? `Taxa de serviço de ${menu.restaurant.service_pct}% opcional. ` : ""}Preços de {new Date().toLocaleDateString("pt-BR")}.
              </footer>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
