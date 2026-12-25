"use client";
// Quem está conhecendo o Visatto vê o cardápio com o próprio nome e a própria cor. Usado na página inicial e pela equipe na visita.
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { EXEMPLOS } from "@/app/home/Exemplos";
import { INTERFACES } from "@/lib/interfaces";
import { CORES, lerCasa, linkPrevia } from "@/lib/previa";

export default function MontarPrevia({ dark = false, onChange }: { dark?: boolean; onChange?: (v: { casa: string; url: string }) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [f, setF] = useState({ casa: "", cor: CORES[0], slug: EXEMPLOS[0].slug, ui: "marca" });
  const [live, setLive] = useState("");
  const [qr, setQr] = useState("");
  const casa = lerCasa(f.casa), ruim = f.casa.trim().length > 1 && !casa;
  const link = casa ? linkPrevia(f.slug, { casa, cor: f.cor, ui: f.ui }) : "";
  useEffect(() => {
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: "100px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  // espera a pessoa parar de digitar para recarregar o celular da tela
  useEffect(() => { if (!near) return; const t = setTimeout(() => setLive(link || `/r/${f.slug}?mesa=7`), link ? 700 : 0); return () => clearTimeout(t); }, [near, link, f.slug]);
  useEffect(() => {
    const url = link ? window.location.origin + link : "";
    onChange?.({ casa, url });
    if (!url) return setQr("");
    QRCode.toString(url, { type: "svg", margin: 1 }).then(setQr).catch(() => {});
  }, [link]); // eslint-disable-line react-hooks/exhaustive-deps
  const chip = (on: boolean) => `min-h-11 rounded-full px-4 text-[15px] font-semibold transition-colors ${on ? (dark ? "bg-white text-[#141b2d]" : "bg-ink text-white") : dark ? "bg-white/10 text-white hover:bg-white/20" : "bg-black/[0.06] text-black/75"}`;
  return (
    <div ref={box} className="grid items-center gap-10 lg:grid-cols-[1.1fr_auto] lg:gap-16">
      <div className="space-y-6">
        <div>
          <label htmlFor="pv-casa" className="mb-2 block text-[16px] font-bold">Nome do restaurante</label>
          <input id="pv-casa" maxLength={40} autoComplete="organization" value={f.casa} onChange={(e) => setF({ ...f, casa: e.target.value })} placeholder="Escreva aqui" className={dark ? "h-14 w-full max-w-md rounded-2xl bg-white/[0.08] px-5 text-[19px] font-semibold text-white ring-1 ring-white/25 placeholder:font-normal placeholder:text-white/60 focus:outline-none focus:ring-2 focus:ring-[#ff7a4d]" : "input h-14 max-w-md text-[18px] font-semibold"} />
          {ruim && <p role="alert" className={`mt-2 text-[14px] ${dark ? "text-[#ffb199]" : "text-red-700"}`}>Use só o nome, sem site nem link.</p>}
        </div>
        <fieldset><legend className="mb-2 text-[16px] font-bold">Tipo de casa</legend><div className="flex flex-wrap gap-2">{EXEMPLOS.map((e) => <button key={e.slug} type="button" aria-pressed={f.slug === e.slug} onClick={() => setF({ ...f, slug: e.slug })} className={chip(f.slug === e.slug)}>{e.tipo}</button>)}</div></fieldset>
        <fieldset><legend className="mb-2 text-[16px] font-bold">Interface</legend><div className="flex flex-wrap gap-2">{INTERFACES.map((x) => <button key={x.id} type="button" aria-pressed={f.ui === x.id} onClick={() => setF({ ...f, ui: x.id })} className={chip(f.ui === x.id)}>{x.nome}</button>)}</div></fieldset>
        <fieldset>
          <legend className="mb-2 text-[16px] font-bold">Cor da marca</legend>
          <div className="flex flex-wrap gap-2.5">
            {CORES.map((c) => <button key={c} type="button" aria-label={`Cor ${c}`} aria-pressed={f.cor === c} onClick={() => setF({ ...f, cor: c })} className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-white/30" style={{ background: c, boxShadow: f.cor === c ? `0 0 0 3px ${dark ? "#07090d" : "#fff"}, 0 0 0 6px ${c === "#1f2937" && dark ? "#fff" : c}` : undefined }}>{f.cor === c && <Icon name="check" size={18} stroke={3} className="text-white" />}</button>)}
            <label className="relative grid h-11 w-11 cursor-pointer place-items-center overflow-hidden rounded-full bg-[conic-gradient(#e11d48,#f59e0b,#16a34a,#0ea5e9,#7c3aed,#e11d48)] ring-1 ring-white/30"><span className="sr-only">Outra cor</span><Icon name="plus" size={18} stroke={3} className="text-white" /><input type="color" value={f.cor} onChange={(e) => setF({ ...f, cor: e.target.value })} className="absolute inset-0 cursor-pointer opacity-0" /></label>
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-4">
          <a href={link || undefined} aria-disabled={!link} target="_blank" rel="noopener" className={`${dark ? "cine-btn" : "btn-primary h-12"} ${link ? "" : "pointer-events-none opacity-50"}`}>Abrir com o meu nome</a>
          {qr && <div className="hidden items-center gap-3 md:flex"><div className="w-[92px] overflow-hidden rounded-xl bg-white" dangerouslySetInnerHTML={{ __html: qr }} /><p className={`max-w-[11rem] text-[14px] ${dark ? "text-white/70" : "text-black/65"}`}>Aponte o celular e veja os pratos na sua mesa.</p></div>}
        </div>
      </div>
      <div className="mx-auto w-[min(300px,82vw)] rounded-[44px] bg-[#0b0e14] p-2.5 shadow-2xl ring-1 ring-white/20">
        <div className="relative aspect-[9/18.5] overflow-hidden rounded-[35px] bg-white">
          {live && <iframe key={live} src={live} title={casa ? `Prévia: ${casa}` : "Cardápio de exemplo"} className="absolute left-0 top-0 h-[130%] w-[130%] origin-top-left border-0" style={{ transform: "scale(0.7693)" }} />}
        </div>
      </div>
    </div>
  );
}
