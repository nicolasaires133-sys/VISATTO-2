"use client";
// Cupons de desconto para entrega e retirada.
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { cleanCode, couponLabel, type CouponKind } from "@/lib/coupons";
import { brl } from "@/lib/format";
import Icon from "@/components/Icon";
import { usePainel } from "../ctx";
import { Confirm, IconButton, Notice, PageHead, Switch, SwitchRow } from "../ui";

type Row = { id: string; code: string; kind: CouponKind; value: number; min_order_cents: number; max_uses: number; once_per_customer: boolean; active: boolean; expired: boolean; expires_on: string | null; uses: number; revenue: number; discount: number };
const EMPTY = { code: "", kind: "pct" as CouponKind, value: "10", min_order: "", max_uses: "", expires_on: "", once_per_customer: true };

export default function Cupons() {
  const { restaurant: r, toast } = usePainel();
  const [list, setList] = useState<Row[] | null>(null);
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState<Row | null>(null);
  const load = useCallback(() => api("/api/painel/cupons").then((d) => setList(d.coupons)).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const set = (p: Partial<typeof EMPTY>) => setF((x) => ({ ...x, ...p }));

  async function run(fn: () => Promise<unknown>, msg: string) {
    setErr("");
    setBusy(true);
    try { await fn(); await load(); toast(msg); return true; } catch (e: any) { setErr(e.message); return false; } finally { setBusy(false); }
  }
  const share = (c: Row) =>
    `https://wa.me/?text=${encodeURIComponent(`${r.name}: use o cupom ${c.code} e ganhe ${couponLabel(c).toLowerCase()}${c.min_order_cents ? ` em pedidos a partir de ${brl(c.min_order_cents)}` : ""}${c.expires_on ? `, até ${c.expires_on.split("-").reverse().join("/")}` : ""}. Peça aqui: ${window.location.origin}/r/${r.slug}?modo=delivery`)}`;

  return (
    <div>
      <PageHead title="Cupons" sub="Descontos para quem pede entrega ou retirada. O cliente digita o código na sacola." />
      {!r.delivery_enabled && !r.pickup_enabled && <div className="mt-5"><Notice tone="warn">Entrega e retirada estão desligadas. Ligue uma delas em Configurações para os clientes poderem usar cupons.</Notice></div>}
      {err && <div className="mt-5" role="alert"><Notice tone="error">{err}</Notice></div>}
      <div className="mt-6 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <form className="card space-y-4 p-5" onSubmit={async (e) => { e.preventDefault(); if (await run(() => api("/api/painel/cupons", { body: f }), "Cupom criado")) setF(EMPTY); }}>
          <h2 className="text-[18px] font-extrabold">Novo cupom</h2>
          <div>
            <label className="label" htmlFor="k-code">Código</label>
            <input id="k-code" className="input font-bold tracking-wide" maxLength={20} autoComplete="off" placeholder="BEMVINDO10" value={f.code} onChange={(e) => set({ code: cleanCode(e.target.value) })} />
          </div>
          <div>
            <label className="label" htmlFor="k-kind">Desconto</label>
            <div className="flex gap-2">
              <select id="k-kind" className="input min-w-0 flex-1" value={f.kind} onChange={(e) => set({ kind: e.target.value as CouponKind, value: e.target.value === "pct" ? "10" : "" })}>
                <option value="pct">Porcentagem (%)</option>
                <option value="valor">Valor em reais (R$)</option>
                <option value="frete">Entrega grátis</option>
              </select>
              {f.kind !== "frete" && <input className="input w-24 shrink-0" inputMode="decimal" aria-label={f.kind === "pct" ? "Porcentagem" : "Valor em reais"} placeholder={f.kind === "pct" ? "10" : "10,00"} value={f.value} onChange={(e) => set({ value: e.target.value })} />}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="k-min">Pedido mínimo (R$)</label>
              <input id="k-min" className="input" inputMode="decimal" placeholder="Sem mínimo" value={f.min_order} onChange={(e) => set({ min_order: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="k-max">Limite de usos</label>
              <input id="k-max" className="input" inputMode="numeric" placeholder="Sem limite" value={f.max_uses} onChange={(e) => set({ max_uses: e.target.value.replace(/\D/g, "") })} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="k-exp">Vale até (opcional)</label>
            <input id="k-exp" type="date" className="input" value={f.expires_on} onChange={(e) => set({ expires_on: e.target.value })} />
          </div>
          <SwitchRow on={f.once_per_customer} onChange={(v) => set({ once_per_customer: v })} title="Uma vez por cliente" text="Confere pelo telefone do pedido." />
          <button className="btn-primary h-12 w-full" disabled={busy || f.code.length < 3}>{busy ? "Salvando..." : "Criar cupom"}</button>
        </form>
        <section aria-label="Seus cupons">
          {!list ? <div className="skeleton h-40 rounded-2xl" /> : list.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-black/15 px-4 py-10 text-center text-[14.5px] text-black/60">Nenhum cupom ainda. Crie o primeiro e mande para seus clientes no WhatsApp.</p>
          ) : (
            <ul className="space-y-3">
              {list.map((c) => {
                const spent = c.max_uses > 0 && c.uses >= c.max_uses;
                return (
                  <li key={c.id} className="card p-4">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[18px] font-extrabold tracking-wide">{c.code}</p>
                        <p className="text-[14px] text-black/65">{couponLabel(c)}{c.min_order_cents ? ` a partir de ${brl(c.min_order_cents)}` : ""}</p>
                        <p className="mt-0.5 text-[13px] text-black/60">
                          {c.expired ? "Vencido" : spent ? "Limite de usos atingido" : c.active ? "Valendo" : "Desligado"}
                          {c.expires_on ? `, até ${c.expires_on.split("-").reverse().join("/")}` : ""}{c.once_per_customer ? ", uma vez por cliente" : ""}
                        </p>
                      </div>
                      <Switch on={c.active} disabled={busy} label={`Cupom ${c.code} ligado`} onChange={(v) => run(() => api(`/api/painel/cupons/${c.id}`, { method: "PUT", body: { active: v } }), v ? "Cupom ligado" : "Cupom desligado")} />
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3 text-[13.5px]">
                      <span className="tnum text-black/65"><b className="text-ink">{c.uses}{c.max_uses ? ` de ${c.max_uses}` : ""}</b> {c.uses === 1 ? "uso" : "usos"}, {brl(c.revenue)} em pedidos, {brl(c.discount)} de desconto</span>
                      <span className="flex shrink-0 gap-1">
                        {c.active && !c.expired && !spent && <a href={share(c)} target="_blank" rel="noopener" className="btn-ghost h-9 px-3 text-[13px]">Enviar</a>}
                        <IconButton icon="trash" label={`Apagar o cupom ${c.code}`} danger onClick={() => setDel(c)} />
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
      {del && <Confirm title={`Apagar o cupom ${del.code}?`} text="Ele para de valer na hora. Os pedidos que já usaram o cupom continuam com o desconto." confirm="Apagar" onCancel={() => setDel(null)} onConfirm={async () => { const c = del; setDel(null); await run(() => api(`/api/painel/cupons/${c.id}`, { method: "DELETE" }), "Cupom apagado"); }} />}
    </div>
  );
}
