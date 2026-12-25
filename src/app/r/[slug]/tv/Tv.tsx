"use client";
// Cardápio na TV: os pratos giram em 3D, com nome, preço e o QR para pedir. Roda sozinho o dia inteiro.
import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { loadModelViewer, cena3d, LUZ } from "@/components/DishViewer";
import { api } from "@/lib/client";
import { readableOnDark } from "@/lib/color";
import { liteGlb } from "@/lib/demoModels";
import { brl } from "@/lib/format";
import { basePrice, promoActive } from "@/lib/options";
import { isHot } from "@/lib/quente";
import type { MenuData } from "../CustomerApp";

const TEMPO = 14_000;

export default function Tv({ slug, initial }: { slug: string; initial: MenuData }) {
  const [menu, setMenu] = useState(initial);
  const [n, setN] = useState(0);
  const [ready, setReady] = useState(false);
  const [show, setShow] = useState(false);
  const [qr, setQr] = useState("");
  const el = useRef<any>(null);
  const r = menu.restaurant, cor = readableOnDark(r.primary_color);
  const list = useMemo(() => {
    const ok = menu.items.filter((i) => i.available && (i.model || i.image));
    const w = (i: (typeof ok)[0]) => (promoActive(i.promo ?? null, i.price_cents) ? 4 : 0) + (i.featured || i.popular ? 2 : 0) + (i.model ? 3 : 0);
    return ok.sort((a, b) => w(b) - w(a)).slice(0, 24);
  }, [menu]);
  const it = list.length ? list[n % list.length] : null;
  const has3d = list.some((i) => i.model);
  useEffect(() => {
    loadModelViewer().then(() => setReady(true)).catch(() => {});
    QRCode.toString(`${window.location.origin}/r/${slug}`, { type: "svg", margin: 1 }).then(setQr).catch(() => {});
    const t = setInterval(() => api<MenuData>(`/api/r/${slug}`).then(setMenu).catch(() => {}), 120_000);
    // memória: uma TV ligada dias seguidos recarrega a página de madrugada
    const night = setInterval(() => { const h = new Date(); if (h.getHours() === 5 && h.getMinutes() < 10 && performance.now() > 3600_000) window.location.reload(); }, 300_000);
    let lock: any;
    const awake = () => !document.hidden && (navigator as any).wakeLock?.request("screen").then((l: any) => (lock = l)).catch(() => {});
    awake();
    document.addEventListener("visibilitychange", awake);
    return () => { clearInterval(t); clearInterval(night); document.removeEventListener("visibilitychange", awake); lock?.release?.(); };
  }, [slug]);
  useEffect(() => {
    if (list.length < 2) return;
    let b: ReturnType<typeof setTimeout>;
    const a = setTimeout(() => { setShow(false); b = setTimeout(() => setN((x) => x + 1), 600); }, TEMPO);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [n, list.length]);
  useEffect(() => {
    if (!it) return;
    if (!it.model || !ready) { setShow(true); return; }
    const m = el.current;
    if (!m) return;
    let stop: (() => void) | undefined;
    const on = () => { cena3d()?.finish(m, { hot: isHot(it.name), dark: true, strength: 0.7 }); stop?.(); if (isHot(it.name)) stop = cena3d()?.keepMoving(m); setShow(true); };
    m.addEventListener("load", on);
    m.addEventListener("error", on);
    if (m.loaded && m.src === liteGlb(it.model.glb)) on();
    return () => { m.removeEventListener("load", on); m.removeEventListener("error", on); stop?.(); };
  }, [it?.id, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const promo = it && promoActive(it.promo ?? null, it.price_cents);
  return (
    <main data-estilo={r.menu_style || "moderno"} onClick={() => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); }} className="fixed inset-0 grid cursor-none grid-rows-[1.1fr_1fr] overflow-hidden bg-[#0f1420] text-white landscape:grid-cols-[1.25fr_1fr] landscape:grid-rows-1">
      <div aria-hidden className="absolute inset-0" style={{ background: `radial-gradient(60% 70% at 32% 46%, color-mix(in srgb, ${cor} 24%, transparent), transparent 72%)` }} />
      <div className={`relative min-h-0 transition-opacity duration-500 ${show ? "opacity-100" : "opacity-0"}`}>
        {ready && has3d && <model-viewer ref={el} src={it?.model ? liteGlb(it.model.glb) : undefined} alt={it?.name ?? "Prato"} auto-rotate={true} auto-rotate-delay="0" rotation-per-second="20deg" camera- interaction-prompt="none" shadow-intensity="1" shadow-softness="0.9" environment-image={LUZ} exposure="1.05" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", background: "transparent", visibility: it?.model ? "visible" : "hidden", ["--poster-color" as any]: "transparent" }}><div slot="progress-bar" /></model-viewer>}
        {it && !it.model && it.image && <img src={it.image} alt="" className="absolute left-1/2 top-1/2 max-h-[78%] max-w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-[3vmin] object-cover" />}
      </div>
      <div className="relative flex min-h-0 flex-col justify-center gap-[2.2vmin] p-[5vmin] landscape:pl-0">
        {it ? (
          <div className={`transition-opacity duration-500 ${show ? "opacity-100" : "opacity-0"}`}>
            {promo && <p className="mb-[1.6vmin] w-fit rounded-full bg-[#b3261e] px-[2.4vmin] py-[0.9vmin] text-[2.6vmin] font-bold">Oferta</p>}
            <h1 className="text-[7.4vmin] font-extrabold leading-[1.02]" style={{ textWrap: "balance" }}>{it.name}</h1>
            {(it.caption || it.description) && <p className="mt-[2vmin] line-clamp-3 text-[2.9vmin] leading-snug text-white/80">{it.caption || it.description}</p>}
            <p className="tnum mt-[2.6vmin] flex items-baseline gap-[2vmin] text-[8vmin] font-extrabold" style={{ color: cor }}>{brl(basePrice(it))}{promo && <s className="text-[3.6vmin] font-semibold text-white/65">{brl(it.price_cents)}</s>}</p>
          </div>
        ) : <p className="text-[4vmin]">Coloque foto ou 3D nos pratos para eles aparecerem aqui.</p>}
        <div className="mt-[2vmin] flex items-center gap-[2.6vmin]">
          {qr && <div className="w-[17vmin] shrink-0 overflow-hidden rounded-[2vmin] bg-white p-[0.6vmin]" dangerouslySetInnerHTML={{ __html: qr }} />}
          <p className="text-[2.8vmin] leading-snug"><b className="block text-[3.2vmin]">{r.name}</b><span className="text-white/80">{has3d ? "Aponte o celular e veja o prato na sua mesa" : "Aponte o celular para ver o cardápio"}</span></p>
        </div>
      </div>
    </main>
  );
}
