"use client";
// Totem ou tablet no balcão: tela de espera, aviso de inatividade e limpeza dos dados entre um cliente e outro.
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import type { T } from "./i18n";

const PARADO = 75, AVISO = 15; // segundos

export default function Totem({ t, color, name, cover, order, onReset }: { t: T; color: string; name: string; cover?: string; order: number | null; onReset: () => void }) {
  const [idle, setIdle] = useState(true);
  const [left, setLeft] = useState<number | null>(null);
  const last = useRef(Date.now());
  const reset = useRef(onReset);
  reset.current = onReset;
  useEffect(() => {
    reset.current();
    const touch = () => { last.current = Date.now(); setLeft(null); };
    const ev = ["pointerdown", "keydown", "scroll", "input"] as const;
    ev.forEach((e) => window.addEventListener(e, touch, { passive: true, capture: true }));
    let lock: any;
    const awake = () => (navigator as any).wakeLock?.request("screen").then((l: any) => (lock = l)).catch(() => {});
    awake();
    const vis = () => !document.hidden && awake();
    document.addEventListener("visibilitychange", vis);
    return () => { ev.forEach((e) => window.removeEventListener(e, touch, { capture: true } as any)); document.removeEventListener("visibilitychange", vis); lock?.release?.(); };
  }, []);
  useEffect(() => {
    if (idle) return;
    last.current = Date.now();
    const limit = order != null ? 14 : PARADO;
    const i = setInterval(() => {
      const s = (Date.now() - last.current) / 1000;
      if (s >= limit) { setLeft(null); setIdle(true); reset.current(); }
      else if (order == null && s >= limit - AVISO) setLeft(Math.ceil(limit - s));
    }, 500);
    return () => clearInterval(i);
  }, [idle, order]);
  if (idle)
    return (
      <button type="button" onClick={() => setIdle(false)} className="fixed inset-0 z-[70] flex w-full flex-col items-center justify-end bg-ink pb-[14vh] text-center text-white">
        {cover && <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />}
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />
        <span className="relative font-display text-[clamp(34px,7vw,72px)] font-extrabold leading-tight">{name}</span>
        <span className="relative mt-6 rounded-full px-10 py-5 text-[clamp(20px,3vw,30px)] font-bold" style={{ background: color }}>{t("totemStart")}</span>
      </button>
    );
  if (order != null)
    return (
      <div role="dialog" aria-modal="true" aria-label={t("totemDone", { n: order })} className="fixed inset-0 z-[70] grid place-items-center bg-white p-8 text-center">
        <div>
          <span className="mx-auto grid h-24 w-24 place-items-center rounded-full text-white" style={{ background: color }}><Icon name="check" size={52} stroke={2.6} /></span>
          <p className="mt-6 font-display text-[clamp(32px,6vw,56px)] font-extrabold leading-tight">{t("totemDone", { n: order })}</p>
          <p className="mt-3 text-[20px] text-black/65">{t("totemDoneSub")}</p>
          <button type="button" onClick={() => { setIdle(true); reset.current(); }} className="btn-dark mt-8 h-16 px-8 text-[19px]">{t("totemNew")}</button>
        </div>
      </div>
    );
  if (left == null) return null;
  return (
    <div role="alertdialog" aria-modal="true" aria-label={t("totemStill")} className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-6">
      <div className="w-full max-w-md rounded-[28px] bg-white p-7 text-center">
        <p className="font-display text-[28px] font-extrabold">{t("totemStill")}</p>
        <p className="mt-2 text-[17px] text-black/65">{t("totemStillSub", { n: left })}</p>
        <button type="button" className="btn mt-6 h-16 w-full text-[19px] text-white" style={{ background: color }}>{t("totemContinue")}</button>
      </div>
    </div>
  );
}
