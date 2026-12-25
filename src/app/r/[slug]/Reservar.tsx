"use client";
// Reservar mesa: dia, horário, pessoas e contato. A resposta da casa aparece aqui mesmo no cardápio.
import { useEffect, useMemo, useState } from "react";
import Icon from "@/components/Icon";
import { api } from "@/lib/client";
import type { PublicRestaurant } from "@/lib/format";
import { horarios, hojeBR, somaDias } from "@/lib/reservas";
import type { Lang } from "@/lib/sell";
import type { Key, T } from "./i18n";
import { CloseButton, save, Sheet, Stepper, store } from "./parts";

export type MinhaReserva = { id: string; day: string; hour: string; people: number; status: string };
const LOCALE: Record<Lang, string> = { pt: "pt-BR", en: "en-US", es: "es" };
export const diaFalado = (d: string, lang: Lang) => new Intl.DateTimeFormat(LOCALE[lang], { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`)).replace(/\./g, "");

/** A reserva que esta pessoa pediu (guardada no celular), com a situação de agora. */
export function useReserva(slug: string) {
  const [mine, setMine] = useState<MinhaReserva | null>(null);
  const key = `gia:${slug}:reserva`;
  useEffect(() => {
    const m = store<MinhaReserva | null>(key, null);
    if (!m || m.day < hojeBR()) return;
    setMine(m);
    let alive = true;
    const look = () => !document.hidden && api<MinhaReserva>(`/api/r/${slug}/reservas?id=${m.id}`).then((x) => { if (alive) { setMine(x); save(key, x); } }).catch((e) => { if (alive && e.status === 404) { setMine(null); save(key, null); } });
    look();
    const t = setInterval(look, 45_000);
    return () => { alive = false; clearInterval(t); };
  }, [slug, key, mine?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return { mine, set: (m: MinhaReserva | null) => { save(key, m); setMine(m); } };
}

export function CartaoReserva({ mine, lang, t, onCancel, onHide, onInvite }: { mine: MinhaReserva; lang: Lang; t: T; onCancel: () => void; onHide: () => void; onInvite?: () => void }) {
  const [ask, setAsk] = useState(false);
  const st = ["pedida", "confirmada", "recusada", "cancelada", "chegou"].includes(mine.status) ? mine.status : "cancelada";
  const tone = st === "confirmada" || st === "chegou" ? "bg-emerald-50 text-emerald-950" : st === "recusada" ? "bg-red-50 text-red-900" : "bg-amber-50 text-amber-950";
  const open = st === "pedida" || st === "confirmada";
  return (
    <div className={`rounded-2xl p-3.5 ${tone}`} role="status">
      <p className="flex items-center gap-2 fs-15 font-bold"><Icon name={st === "confirmada" ? "check" : "clock"} size={18} /> {t(`bk_${st}` as Key)}</p>
      <p className="mt-0.5 fs-14">{diaFalado(mine.day, lang)}, {mine.hour} · {mine.people === 1 ? t("bkPeople1") : t("bkPeopleN", { n: mine.people })}</p>
      <button type="button" onClick={() => (!open ? onHide() : ask ? onCancel() : setAsk(true))} className="mt-1 inline-flex min-h-10 items-center fs-13.5 font-semibold underline underline-offset-2">{!open ? t("dismiss") : ask ? t("bkCancelSure") : t("bkCancel")}</button>
      {open && onInvite && <button type="button" onClick={onInvite} className="ml-5 inline-flex min-h-10 items-center gap-1.5 fs-13.5 font-semibold underline underline-offset-2"><Icon name="users" size={15} /> {t("inviteBtn")}</button>}
    </div>
  );
}

export function ReservarSheet({ slug, r, lang, t, color, onClose, onDone }: { slug: string; r: PublicRestaurant; lang: Lang; t: T; color: string; onClose: () => void; onDone: (m: MinhaReserva) => void }) {
  const s = r.booking!;
  const dias = useMemo(() => { const h = hojeBR(); return Array.from({ length: 30 }, (_, i) => somaDias(h, i)).filter((d) => horarios(r.hours, d, s.antes).length); }, [r.hours, s.antes]);
  const [day, setDay] = useState(dias[0] ?? "");
  const [hour, setHour] = useState("");
  const [people, setPeople] = useState(2);
  const [c, setC] = useState(() => { const x = store<{ name?: string; phone?: string }>("gia:customer", {}); return { name: x.name ?? "", phone: x.phone ?? "" }; });
  const [note, setNote] = useState("");
  const [site, setSite] = useState("");
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const hs = useMemo(() => (day ? horarios(r.hours, day, s.antes) : []), [r.hours, day, s.antes]);
  useEffect(() => { setHour((h) => (hs.includes(h) ? h : "")); }, [hs]);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!hour) return setErr(t("bkPickHour"));
    setErr("");
    setBusy(true);
    try {
      const { id } = await api<{ id: string }>(`/api/r/${slug}/reservas`, { body: { ...c, people, day, hour, note, consent, site } });
      save("gia:customer", { ...store<object>("gia:customer", {}), ...c });
      onDone({ id, day, hour, people, status: "pedida" });
    } catch (e: any) { setErr(e.message); setBusy(false); }
  }
  const chip = (on: boolean) => `min-h-11 shrink-0 rounded-xl px-3.5 fs-14.5 font-semibold ring-1 transition-colors ${on ? "text-white ring-transparent" : "bg-white ring-black/12"}`;
  return (
    <Sheet onClose={onClose} label={t("bkTitle")}>
      <form onSubmit={send} className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 className="fs-22 font-extrabold">{t("bkTitle")}</h3>
          <CloseButton onClick={onClose} />
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {!dias.length ? <p className="py-8 text-center text-black/60">{t("bkNone")}</p> : (
            <>
              {s.aviso && <p className="rounded-xl bg-[#efefeb] px-3.5 py-3 fs-14">{s.aviso}</p>}
              <div className="flex items-center justify-between gap-3">
                <span className="fs-15.5 font-bold">{t("bkPeople")}</span>
                <Stepper qty={people} min={1} size="lg" onChange={(q) => setPeople(Math.max(1, Math.min(s.max, q)))} />
              </div>
              <fieldset>
                <legend className="label">{t("bkDay")}</legend>
                <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
                  {dias.map((d) => <button key={d} type="button" aria-pressed={d === day} onClick={() => setDay(d)} className={chip(d === day)} style={d === day ? { background: color } : undefined}>{diaFalado(d, lang)}</button>)}
                </div>
              </fieldset>
              <fieldset>
                <legend className="label">{t("bkHour")}</legend>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {hs.map((h) => <button key={h} type="button" aria-pressed={h === hour} onClick={() => setHour(h)} className={`tnum ${chip(h === hour)}`} style={h === hour ? { background: color } : undefined}>{h}</button>)}
                </div>
              </fieldset>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div><label className="label" htmlFor="rs-nome">{t("yourName")}</label><input id="rs-nome" className="input" required minLength={2} maxLength={80} autoComplete="name" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></div>
                <div><label className="label" htmlFor="rs-fone">{t("phone")}</label><input id="rs-fone" className="input" required inputMode="tel" autoComplete="tel" maxLength={20} value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} placeholder="(11) 99999-9999" /></div>
              </div>
              <div><label className="label" htmlFor="rs-obs">{t("bkNote")}</label><input id="rs-obs" className="input" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("bkNotePh")} /></div>
              <input tabIndex={-1} aria-hidden autoComplete="off" className="absolute -left-[999rem] h-0 w-0" value={site} onChange={(e) => setSite(e.target.value)} />
              <label className="flex items-start gap-2.5 fs-14 text-black/75">
                <input type="checkbox" required className="mt-0.5 h-5 w-5 shrink-0 accent-[#172033]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                {t("bkConsent", { r: r.name })}
              </label>
            </>
          )}
          {err && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 fs-14 text-red-800">{err}</p>}
        </div>
        {dias.length > 0 && (
          <div className="border-t border-line bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button disabled={busy} className="btn h-[52px] w-full fs-16 text-white" style={{ background: color }}>{busy ? t("sending") : t("bkSend")}</button>
          </div>
        )}
      </form>
    </Sheet>
  );
}
