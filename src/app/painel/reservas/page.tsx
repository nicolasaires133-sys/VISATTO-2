"use client";
// Reservas de mesa: o que o cliente pediu pelo cardápio e o que a equipe anotou por telefone.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "@/components/Icon";
import { api } from "@/lib/client";
import { dataFalada, horarios, somaDias, type StatusReserva } from "@/lib/reservas";
import { usePainel } from "../ctx";
import FilaAgora from "./FilaAgora";
import { Dialog, Notice, PageHead } from "../ui";

type Row = { id: string; name: string; phone: string; people: number; day: string; hour: string; note: string; status: StatusReserva };
const SITUACAO: Record<StatusReserva, [string, string]> = {
  pedida: ["Esperando resposta", "bg-amber-100 text-amber-950"],
  confirmada: ["Confirmada", "bg-emerald-100 text-emerald-900"],
  recusada: ["Recusada", "bg-black/[0.06] text-black/60"],
  cancelada: ["Cancelada pelo cliente", "bg-black/[0.06] text-black/60"],
  chegou: ["Chegou", "bg-ink text-white"],
  faltou: ["Não veio", "bg-red-100 text-red-800"],
};

export default function Reservas() {
  const { restaurant: r, role, toast, bookings, refreshOrders } = usePainel();
  const [list, setList] = useState<Row[] | null>(null);
  const [today, setToday] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const [novo, setNovo] = useState(false);
  const [antigas, setAntigas] = useState(false);
  const [fila, setFila] = useState(false);
  useEffect(() => { if (window.location.hash === "#fila") setFila(true); }, []);
  const load = useCallback(() => api<{ bookings: Row[]; today: string }>("/api/painel/reservas").then((d) => { setList(d.bookings); setToday(d.today); setErr(""); }).catch((e) => { setErr(e.message); setList((l) => l ?? []); }), []);
  // chegou reserva nova (o painel avisa em qualquer tela): atualiza a lista
  useEffect(() => { load(); }, [load, bookings]);

  const zap = (b: Row, texto: string) => `https://wa.me/${b.phone.startsWith("55") && b.phone.length > 11 ? b.phone : `55${b.phone}`}?text=${encodeURIComponent(texto)}`;
  const quando = (b: Row) => `${b.day === today ? "hoje" : b.day === somaDias(today, 1) ? "amanhã" : dataFalada(b.day)}, às ${b.hour}`;
  async function set(b: Row, status: StatusReserva, msg: string) {
    setBusy(b.id);
    try { await api("/api/painel/reservas", { method: "PUT", body: { id: b.id, status } }); await load(); refreshOrders(); toast(msg); } catch (e: any) { setErr(e.message); }
    setBusy("");
  }
  const dias = useMemo(() => {
    const m = new Map<string, Row[]>();
    for (const b of (list ?? []).filter((x) => (antigas ? x.day < today : x.day >= today))) m.set(b.day, [...(m.get(b.day) ?? []), b]);
    return [...m].sort((a, b) => (antigas ? b[0].localeCompare(a[0]) : a[0].localeCompare(b[0])));
  }, [list, today, antigas]);
  const manage = role === "dono" || role === "caixa";

  return (
    <div>
      <PageHead title="Reservas e fila" sub="Quem quer mesa, quem já está confirmado e quem espera na porta.">
        {manage && <button className="btn-primary" onClick={() => setNovo(true)}><Icon name="plus" size={17} stroke={2.4} /> Anotar reserva</button>}
      </PageHead>
      {role === "dono" && !r.booking?.on && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-cream p-4">
          <p className="min-w-0 flex-1 basis-60 text-[14.5px]"><b>O botão “Reservar mesa” está desligado no cardápio.</b> Ligue para o cliente pedir a mesa sozinho, sem ligar para o restaurante.</p>
          <Link href="/painel/config#reservas" className="btn-dark h-11">Ligar em Configurações</Link>
        </div>
      )}
      {err && <div className="mt-5"><Notice tone="error">{err}</Notice></div>}
      <div className="mt-5 flex w-fit rounded-xl bg-black/[0.05] p-1 text-[14px] font-semibold" role="tablist">
        {[["Próximas", false], ["Últimos 7 dias", true]].map(([l, v]) => <button key={String(l)} type="button" role="tab" aria-selected={!fila && antigas === v} onClick={() => { setFila(false); setAntigas(v as boolean); }} className={`min-h-10 whitespace-nowrap rounded-lg px-3 sm:px-4 ${!fila && antigas === v ? "bg-white shadow-sm" : "text-black/60"}`}>{l}</button>)}
        <button type="button" role="tab" aria-selected={fila} onClick={() => setFila(true)} className={`min-h-10 whitespace-nowrap rounded-lg px-3 sm:px-4 ${fila ? "bg-white shadow-sm" : "text-black/60"}`}>Fila agora</button>
      </div>
      {fila ? <FilaAgora /> : !list ? <div className="skeleton mt-5 h-40 rounded-2xl" /> : dias.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-black/15 px-4 py-12 text-center text-[14.5px] text-black/60">{antigas ? "Nenhuma reserva nos últimos 7 dias." : "Nenhuma reserva marcada."}</p>
      ) : dias.map(([d, rows]) => {
        const vale = rows.filter((b) => ["pedida", "confirmada", "chegou"].includes(b.status));
        return (
          <section key={d} className="mt-7">
            <h2 className="flex flex-wrap items-baseline gap-x-2.5 text-[19px] font-extrabold first-letter:uppercase">{d === today ? "Hoje" : d === somaDias(today, 1) ? "Amanhã" : dataFalada(d)} <span className="text-[14px] font-semibold text-black/60">{vale.length} {vale.length === 1 ? "mesa" : "mesas"}, {vale.reduce((s, b) => s + b.people, 0)} pessoas</span></h2>
            <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {rows.map((b) => (
                <li key={b.id} className={`card p-4 ${["recusada", "cancelada"].includes(b.status) ? "opacity-65" : ""}`}>
                  <div className="flex items-start gap-3.5">
                    <p className="tnum w-[62px] shrink-0 text-[22px] font-extrabold leading-tight">{b.hour}</p>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[16.5px] font-bold">{b.name}</p>
                      <p className="text-[14px] text-black/65">{b.people} {b.people === 1 ? "pessoa" : "pessoas"}</p>
                      {b.note && <p className="mt-1 text-[14px] text-black/75">{b.note}</p>}
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12.5px] font-bold ${SITUACAO[b.status][1]}`}>{SITUACAO[b.status][0]}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                    {b.status === "pedida" && manage && (
                      <>
                        <button disabled={busy === b.id} className="btn-primary h-10" onClick={() => set(b, "confirmada", "Reserva confirmada")}>Confirmar</button>
                        <button disabled={busy === b.id} className="btn-ghost h-10" onClick={() => set(b, "recusada", "Reserva recusada")}>Não tenho mesa</button>
                      </>
                    )}
                    {b.status === "confirmada" && b.day <= today && (
                      <>
                        <button disabled={busy === b.id} className="btn-dark h-10" onClick={() => set(b, "chegou", "Marcado: chegou")}>Chegou</button>
                        <button disabled={busy === b.id} className="btn-ghost h-10" onClick={() => set(b, "faltou", "Marcado: não veio")}>Não veio</button>
                      </>
                    )}
                    {(b.status === "chegou" || b.status === "faltou") && <button disabled={busy === b.id} className="btn-ghost h-10" onClick={() => set(b, "confirmada", "Voltou para confirmada")}>Desfazer</button>}
                    {b.phone && !["cancelada"].includes(b.status) && (
                      <a className="btn-ghost h-10" target="_blank" rel="noopener" href={zap(b, b.status === "recusada" ? `Olá, ${b.name}! Aqui é do ${r.name}. Infelizmente não temos mesa ${quando(b)}. Quer tentar outro horário?` : b.status === "pedida" ? `Olá, ${b.name}! Aqui é do ${r.name}, sobre o seu pedido de reserva ${quando(b)}.` : `Olá, ${b.name}! Sua mesa no ${r.name} está reservada: ${quando(b)}, para ${b.people} ${b.people === 1 ? "pessoa" : "pessoas"}. Se mudar de planos, avise por aqui.`)}>
                        <Icon name="chat" size={16} /> WhatsApp
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {novo && <Nova today={today} hours={r.hours} onClose={() => setNovo(false)} onDone={() => { setNovo(false); load(); toast("Reserva anotada"); }} />}
    </div>
  );
}

function Nova({ today, hours, onClose, onDone }: { today: string; hours: unknown; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ name: "", phone: "", people: "2", day: today, hour: "", note: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const hs = horarios(hours, f.day, 0);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  return (
    <Dialog onClose={onClose} label="Anotar reserva">
      <form className="space-y-4 overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(""); try { await api("/api/painel/reservas", { body: f }); onDone(); } catch (x: any) { setErr(x.message); setBusy(false); } }}>
        <h2 className="text-[21px] font-extrabold">Anotar reserva</h2>
        <div><label className="label" htmlFor="nr-nome">Nome</label><input id="nr-nome" className="input" autoFocus required maxLength={80} value={f.name} onChange={(e) => set({ name: e.target.value })} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="nr-fone">WhatsApp (opcional)</label><input id="nr-fone" className="input" inputMode="tel" maxLength={20} value={f.phone} onChange={(e) => set({ phone: e.target.value })} /></div>
          <div><label className="label" htmlFor="nr-p">Pessoas</label><input id="nr-p" className="input" inputMode="numeric" required value={f.people} onChange={(e) => set({ people: e.target.value.replace(/\D/g, "").slice(0, 3) })} /></div>
          <div><label className="label" htmlFor="nr-dia">Dia</label><input id="nr-dia" type="date" className="input" required min={today} value={f.day} onChange={(e) => set({ day: e.target.value })} /></div>
          <div><label className="label" htmlFor="nr-hora">Horário</label><input id="nr-hora" type="time" list="nr-hs" className="input" required value={f.hour} onChange={(e) => set({ hour: e.target.value })} /><datalist id="nr-hs">{hs.map((h) => <option key={h} value={h} />)}</datalist></div>
        </div>
        <div><label className="label" htmlFor="nr-obs">Observação (opcional)</label><input id="nr-obs" className="input" maxLength={200} placeholder="Aniversário, perto da janela..." value={f.note} onChange={(e) => set({ note: e.target.value })} /></div>
        {err && <Notice tone="error">{err}</Notice>}
        <div className="flex gap-2"><button type="button" className="btn-ghost h-12 flex-1" onClick={onClose}>Cancelar</button><button className="btn-primary h-12 flex-1" disabled={busy}>{busy ? "Salvando..." : "Salvar"}</button></div>
      </form>
    </Dialog>
  );
}
