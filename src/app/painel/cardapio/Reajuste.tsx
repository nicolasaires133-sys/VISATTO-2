"use client";
// Reajustar vários preços de uma vez, vendo antes como fica.
import { useMemo, useState } from "react";
import { api } from "@/lib/client";
import { brl, type Category, type MenuItem } from "@/lib/format";
import { ARREDONDAR, novoPreco, type Arredonda } from "@/lib/reajuste";
import { Dialog, Notice } from "../ui";

export type Antes = { id: string; price_cents: number }[];
export default function Reajuste({ categories, items, onClose, onDone }: { categories: Category[]; items: MenuItem[]; onClose: () => void; onDone: (n: number, antes: Antes) => void }) {
  const [sobe, setSobe] = useState(true);
  const [pct, setPct] = useState("10");
  const [round, setRound] = useState<Arredonda>("90");
  const semCat = items.some((i) => !categories.some((c) => c.id === i.category_id));
  const all = [...categories.map((c) => ({ id: c.id, name: c.name })), ...(semCat ? [{ id: "", name: "Sem categoria" }] : [])];
  const [cats, setCats] = useState<string[]>(() => all.map((c) => c.id));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const p = (sobe ? 1 : -1) * (Number(pct.replace(",", ".")) || 0);
  const muda = useMemo(() => items.filter((i) => cats.includes(categories.some((c) => c.id === i.category_id) ? i.category_id! : "")).map((i) => ({ i, n: novoPreco(i.price_cents, p, round) })).filter((x) => x.n !== x.i.price_cents), [items, categories, cats, p, round]);
  const ruim = Math.abs(p) > 50 || p === 0;
  async function go() {
    setBusy(true); setErr("");
    try { const d = await api<{ n: number; antes: Antes }>("/api/painel/items/precos", { body: { pct: p, round, categories: cats } }); onDone(d.n, d.antes); } catch (e: any) { setErr(e.message); setBusy(false); }
  }
  const chip = (on: boolean) => `min-h-10 rounded-full px-3.5 text-[13.5px] font-semibold ${on ? "bg-ink text-white" : "bg-black/[0.06] text-black/70"}`;
  return (
    <Dialog onClose={onClose} label="Reajustar preços" wide>
      <div className="space-y-5 overflow-y-auto p-5">
        <h2 className="text-[21px] font-extrabold">Reajustar preços</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex rounded-xl bg-black/[0.05] p-1 text-[14.5px] font-semibold" role="radiogroup" aria-label="Aumentar ou baixar">
            {([["Aumentar", true], ["Baixar", false]] as const).map(([l, v]) => <button key={l} type="button" role="radio" aria-checked={sobe === v} onClick={() => setSobe(v)} className={`min-h-10 rounded-lg px-4 ${sobe === v ? "bg-white shadow-sm" : "text-black/60"}`}>{l}</button>)}
          </div>
          <div className="relative w-28"><label className="sr-only" htmlFor="rj-pct">Porcentagem</label><input id="rj-pct" className="input h-12 pr-9 text-lg font-bold" inputMode="decimal" value={pct} onChange={(e) => setPct(e.target.value.replace(/[^\d,.]/g, "").slice(0, 5))} /><span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-bold text-black/60">%</span></div>
        </div>
        <div><p className="label">Arredondar</p><div className="flex flex-wrap gap-1.5">{ARREDONDAR.map((a) => <button key={a.id} type="button" aria-pressed={round === a.id} onClick={() => setRound(a.id)} className={chip(round === a.id)}>{a.nome}</button>)}</div></div>
        <div>
          <div className="flex items-center justify-between"><p className="label">Em quais categorias</p><button type="button" className="mb-1 min-h-9 text-[13.5px] font-semibold underline underline-offset-2" onClick={() => setCats(cats.length === all.length ? [] : all.map((c) => c.id))}>{cats.length === all.length ? "Desmarcar todas" : "Marcar todas"}</button></div>
          <div className="flex flex-wrap gap-1.5">{all.map((c) => <button key={c.id} type="button" aria-pressed={cats.includes(c.id)} onClick={() => setCats(cats.includes(c.id) ? cats.filter((x) => x !== c.id) : [...cats, c.id])} className={chip(cats.includes(c.id))}>{c.name}</button>)}</div>
        </div>
        {ruim ? <p className="text-[14px] text-black/60">Use uma porcentagem de 0,1 a 50.</p> : (
          <div>
            <p className="label">Como fica ({muda.length} {muda.length === 1 ? "prato muda" : "pratos mudam"})</p>
            <ul className="max-h-56 divide-y divide-line overflow-y-auto rounded-xl px-3 ring-1 ring-black/10">
              {muda.map(({ i, n }) => <li key={i.id} className="flex items-center gap-3 py-2 text-[14px]"><span className="min-w-0 flex-1 truncate">{i.name}</span><s className="tnum text-black/60">{brl(i.price_cents)}</s><b className="tnum">{brl(n)}</b></li>)}
              {!muda.length && <li className="py-3 text-[14px] text-black/60">Nenhum preço muda.</li>}
            </ul>
            <p className="mt-2 text-[13px] text-black/60">Promoções e adicionais continuam com o preço de hoje.</p>
          </div>
        )}
        {err && <Notice tone="error">{err}</Notice>}
      </div>
      <div className="flex gap-2 border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button type="button" className="btn-ghost h-12 flex-1" onClick={onClose}>Cancelar</button>
        <button type="button" className="btn-primary h-12 flex-1" disabled={busy || ruim || !muda.length} onClick={go}>{busy ? "Salvando..." : `Mudar ${muda.length} ${muda.length === 1 ? "preço" : "preços"}`}</button>
      </div>
    </Dialog>
  );
}
