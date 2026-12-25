"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { api } from "@/lib/client";
import { usePainel } from "../ctx";
import { Notice } from "../ui";

type Item = { id: string; name: string; phone: string; people: number; status: "esperando" | "chamado"; created_at: string; called_at: string | null };
export default function FilaAgora() {
  const { restaurant: r, role, toast, refreshOrders } = usePainel();
  const [list, setList] = useState<Item[] | null>(null);
  const [f, setF] = useState({ name: "", people: "2" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const load = useCallback(() => api<{ fila: Item[] }>("/api/painel/fila").then((d) => { setList(d.fila); setErr(""); setNow(Date.now()); }).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); const t = setInterval(() => !document.hidden && load(), 8000); return () => clearInterval(t); }, [load]);
  async function run(fn: () => Promise<unknown>, msg: string) { setBusy(true); try { await fn(); await load(); refreshOrders(); toast(msg); } catch (e: any) { setErr(e.message); } setBusy(false); }
  const set = (x: Item, status: string, msg: string) => run(() => api("/api/painel/fila", { method: "PUT", body: { id: x.id, status } }), msg);
  const min = (d: string) => Math.max(0, Math.round((now - new Date(d).getTime()) / 60_000));
  return (
    <div className="mt-5">
      {role === "dono" && !r.booking?.fila && <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-cream p-4"><p className="min-w-0 flex-1 basis-60 text-[14.5px]"><b>A fila pelo celular está desligada.</b> Ligue e ponha o QR na porta: o cliente entra sozinho e o celular dele avisa quando a mesa fica pronta.</p><Link href="/painel/config#reservas" className="btn-dark h-11">Ligar em Configurações</Link></div>}
      {err && <Notice tone="error">{err}</Notice>}
      <form className="flex flex-wrap items-end gap-2.5" onSubmit={(e) => { e.preventDefault(); if (f.name.trim().length > 1) run(() => api("/api/painel/fila", { body: f }), "Na fila").then(() => setF({ name: "", people: "2" })); }}>
        <div className="min-w-0 flex-1 basis-44 sm:max-w-xs"><label className="label" htmlFor="fa-n">Pôr na fila</label><input id="fa-n" className="input h-11" maxLength={60} placeholder="Nome" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div className="w-24"><label className="label" htmlFor="fa-p">Pessoas</label><input id="fa-p" className="input h-11" inputMode="numeric" value={f.people} onChange={(e) => setF({ ...f, people: e.target.value.replace(/\D/g, "").slice(0, 2) })} /></div>
        <button className="btn-dark h-11" disabled={busy || f.name.trim().length < 2}>Adicionar</button>
      </form>
      {!list ? <div className="skeleton mt-5 h-32 rounded-2xl" /> : !list.length ? <p className="mt-5 rounded-2xl border border-dashed border-black/15 px-4 py-12 text-center text-[14.5px] text-black/60">Ninguém esperando agora.</p> : (
        <ol className="mt-5 space-y-2.5">
          {list.map((x, i) => (
            <li key={x.id} className={`card flex flex-wrap items-center gap-x-4 gap-y-3 p-4 ${x.status === "chamado" ? "ring-2 ring-leaf" : ""}`}>
              <span className="tnum w-8 text-[22px] font-extrabold">{i + 1}</span>
              <span className="min-w-0 flex-1 basis-40"><b className="block truncate text-[16.5px]">{x.name}</b><span className="text-[14px] text-black/65">{x.people} {x.people === 1 ? "pessoa" : "pessoas"}, {x.status === "chamado" ? `chamado há ${min(x.called_at ?? x.created_at)} min` : `esperando há ${min(x.created_at)} min`}</span></span>
              <span className="flex flex-wrap gap-2">
                <button disabled={busy} className={`${x.status === "chamado" ? "btn-ghost" : "btn-primary"} h-10`} onClick={() => set(x, "chamado", `${x.name}: chamado`)}><Icon name="bell" size={16} /> {x.status === "chamado" ? "Chamar de novo" : "Chamar"}</button>
                {x.phone && <a className="btn-ghost h-10" target="_blank" rel="noopener" href={`https://wa.me/${x.phone.startsWith("55") && x.phone.length > 11 ? x.phone : `55${x.phone}`}?text=${encodeURIComponent(`Olá, ${x.name}! Sua mesa no ${r.name} está pronta. Pode vir até a recepção.`)}`}><Icon name="chat" size={16} /> WhatsApp</a>}
                <button disabled={busy} className="btn-dark h-10" onClick={() => set(x, "sentou", `${x.name} sentou`)}>Sentou</button>
                <button disabled={busy} className="btn-ghost h-10" onClick={() => set(x, "desistiu", `${x.name} saiu da fila`)}>Desistiu</button>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
