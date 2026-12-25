"use client";
// Monta o convite em 3D de um prato e manda pelo WhatsApp (ou por onde a pessoa quiser).
import { useState } from "react";
import Icon from "@/components/Icon";
import { linkConvite, lerNome, OCASIOES, type Convite } from "@/lib/convite";
import { hojeBR, somaDias } from "@/lib/reservas";
import type { T } from "./i18n";
import { CloseButton, Sheet, store } from "./parts";

export default function ConvidarSheet({ slug, prato, nome, casa, color, t, inicial, onClose }: { slug: string; prato: string; nome: string; casa: string; color: string; t: T; inicial?: { dia: string; hora: string }; onClose: () => void }) {
  const [c, setC] = useState<Convite>(() => ({ de: lerNome(store<{ name?: string }>("gia:customer", {}).name).split(" ")[0] ?? "", tipo: "jantar", dia: inicial?.dia ?? "", hora: inicial?.hora ?? "" }));
  const set = (p: Partial<Convite>) => setC((x) => ({ ...x, ...p }));
  const limpo = { ...c, de: lerNome(c.de) };
  const url = () => window.location.origin + linkConvite(slug, prato, limpo);
  const texto = () => `${c.tipo === "olha" ? "Olha este prato" : "Vamos?"} ${nome} (${casa}). Abra e veja em 3D na sua mesa: ${url()}`;
  return (
    <Sheet onClose={onClose} label={t("invite")}>
      <div className="space-y-5 overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-3"><div><h3 className="fs-22 font-extrabold leading-tight">{t("invite")}</h3><p className="mt-1 fs-14.5 text-black/60">{t("inviteSub")}</p></div><CloseButton onClick={onClose} className="shrink-0" /></div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("invite")}>
          {OCASIOES.map((o) => <button key={o.id} type="button" role="radio" aria-checked={c.tipo === o.id} onClick={() => set({ tipo: o.id })} className={`min-h-11 rounded-full px-4 fs-14.5 font-semibold ${c.tipo === o.id ? "text-white" : "bg-black/[0.06] text-black/75"}`} style={c.tipo === o.id ? { background: color } : undefined}>{o.botao}</button>)}
        </div>
        <div><label className="label" htmlFor="cv-de">{t("yourName")}</label><input id="cv-de" className="input" maxLength={20} autoComplete="given-name" value={c.de} onChange={(e) => set({ de: e.target.value })} /></div>
        {c.tipo !== "olha" && (
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="cv-dia">{t("bkDay")}</label><input id="cv-dia" type="date" className="input" min={hojeBR()} max={somaDias(hojeBR(), 365)} value={c.dia} onChange={(e) => set({ dia: e.target.value })} /></div>
            <div><label className="label" htmlFor="cv-hora">{t("bkHour")}</label><input id="cv-hora" type="time" className="input" value={c.hora} disabled={!c.dia} onChange={(e) => set({ hora: e.target.value })} /></div>
          </div>
        )}
        <div className="space-y-2.5">
          <button type="button" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(texto())}`, "_blank", "noopener")} className="btn h-[52px] w-full fs-16 text-white" style={{ background: "#157a45" }}><Icon name="chat" size={19} /> {t("inviteWa")}</button>
          <div className="grid grid-cols-2 gap-2.5">
            <a href={linkConvite(slug, prato, limpo)} target="_blank" rel="noopener" className="btn-ghost h-12">{t("inviteSee")}</a>
            <button type="button" className="btn-ghost h-12" onClick={async () => { try { if (navigator.share) await navigator.share({ text: texto() }); else await navigator.clipboard.writeText(texto()); } catch {} }}><Icon name="share" size={17} /> {t("inviteOther")}</button>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
