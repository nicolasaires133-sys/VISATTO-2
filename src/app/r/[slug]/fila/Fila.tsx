"use client";
// Tela da fila no celular do cliente: entra, vê a posição e é avisado quando a mesa fica pronta.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { api } from "@/lib/client";
import { readable, readableOnDark } from "@/lib/color";
import { save, Stepper, store, useMenuTheme } from "../parts";

type Vez = { id: string; status: string; people: number; na_frente: number };
let audio: AudioContext | null = null;
function toca() {
  try {
    const c = (audio ??= new AudioContext());
    c.resume();
    [0, 0.25, 0.5].forEach((t, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = [660, 880, 1175][i]; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.3, c.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + t + 0.22); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.24); });
  } catch {}
}

/** Quem está na fila e foi ver o cardápio continua vendo a posição, e é avisado ali mesmo. */
export function FilaAviso({ slug, color }: { slug: string; color: string }) {
  const [v, setV] = useState<Vez | null>(null);
  const prev = useRef("");
  useEffect(() => {
    const id = store<string>(`gia:${slug}:fila`, "");
    if (!id) return;
    let alive = true;
    const look = () => api<Vez>(`/api/r/${slug}/fila?id=${id}`).then((x) => alive && setV(x)).catch((e) => { if (e.status === 404) save(`gia:${slug}:fila`, ""); });
    look();
    const t = setInterval(look, 10_000);
    return () => { alive = false; clearInterval(t); };
  }, [slug]);
  useEffect(() => {
    if (v?.status === "chamado" && prev.current === "esperando") { toca(); try { navigator.vibrate?.([300, 120, 300, 120, 500]); } catch {} }
    prev.current = v?.status ?? "";
  }, [v]);
  if (v?.status !== "esperando" && v?.status !== "chamado") return null;
  const pronta = v.status === "chamado";
  return (
    <Link href={`/r/${slug}/fila`} role="status" className={`fixed inset-x-3 top-3 z-[55] mx-auto flex max-w-md items-center gap-3 rounded-2xl px-4 py-3 text-white shadow-xl ${pronta ? "animate-bump" : ""}`} style={{ background: pronta ? color : "#172033" }}>
      <Icon name={pronta ? "bell" : "clock"} size={22} /><b className="flex-1 fs-15.5">{pronta ? "Sua mesa está pronta! Vá até a recepção." : `Você é o ${v.na_frente + 1}º da fila`}</b><Icon name="right" size={17} />
    </Link>
  );
}

export default function Fila({ slug, casa, cor, tema, estilo, logo, ligada }: { slug: string; casa: string; cor: string; tema?: string; estilo: string; logo: string; ligada: boolean }) {
  useMenuTheme(tema);
  const key = `gia:${slug}:fila`, color = readable(cor);
  const [vez, setVez] = useState<Vez | null>(null);
  const [n, setN] = useState<number | null>(null);
  const [f, setF] = useState({ name: "", phone: "", site: "" });
  const [people, setPeople] = useState(2);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sair, setSair] = useState(false);
  const prev = useRef("");
  useEffect(() => {
    const c = store<{ name?: string }>("gia:customer", {});
    setF((x) => ({ ...x, name: c.name ?? "" }));
    const id = store<string>(key, "");
    if (id) api<Vez>(`/api/r/${slug}/fila?id=${id}`).then(setVez).catch(() => save(key, ""));
    api<{ esperando: number }>(`/api/r/${slug}/fila`).then((d) => setN(d.esperando)).catch(() => {});
  }, [slug, key]);
  const id = vez?.id, viva = vez?.status === "esperando" || vez?.status === "chamado";
  useEffect(() => {
    if (!id || !viva) return;
    const look = () => api<Vez>(`/api/r/${slug}/fila?id=${id}`).then(setVez).catch(() => {});
    const t = setInterval(look, 10_000);
    document.addEventListener("visibilitychange", look);
    let lock: any;
    (navigator as any).wakeLock?.request("screen").then((l: any) => (lock = l)).catch(() => {});
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", look); lock?.release?.(); };
  }, [id, viva, slug]);
  useEffect(() => {
    if (vez?.status === "chamado" && prev.current === "esperando") { toca(); try { navigator.vibrate?.([300, 120, 300, 120, 500]); } catch {} }
    prev.current = vez?.status ?? "";
    document.title = !vez ? `Fila · ${casa}` : vez.status === "chamado" ? "Sua mesa está pronta!" : vez.status === "esperando" ? `${vez.na_frente + 1}º na fila · ${casa}` : `Fila · ${casa}`;
  }, [vez, casa]);
  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    try { audio ??= new AudioContext(); audio.resume(); } catch {} // o toque libera o som para o aviso
    try { const v = await api<Vez>(`/api/r/${slug}/fila`, { body: { ...f, people } }); save(key, v.id); setVez(v); } catch (x: any) { setErr(x.message); }
    setBusy(false);
  }
  const fim = () => { save(key, ""); setVez(null); setSair(false); };
  return (
    <main data-estilo={estilo} className="mx-auto min-h-dvh max-w-md bg-white px-5 pb-10 pt-8" style={{ ["--color-brand" as any]: color, ["--accent-light" as any]: color, ["--accent-dark" as any]: readableOnDark(color) }}>
      <div className="flex items-center gap-3">{logo && <img src={logo} alt="" className="h-12 w-12 rounded-xl object-cover" />}<p className="font-display fs-19 font-extrabold">{casa}</p></div>
      {vez ? (
        <section className="mt-10 text-center" aria-live="polite">
          {vez.status === "esperando" && (<>
            <p className="fs-17 font-semibold text-black/70">Você é o</p>
            <p className="tnum font-display fs-112 font-extrabold leading-none" style={{ color: "var(--accent-ink)" }}>{vez.na_frente + 1}º</p>
            <p className="fs-17 font-semibold text-black/70">da fila, para {vez.people} {vez.people === 1 ? "pessoa" : "pessoas"}</p>
            <p className="mx-auto mt-5 max-w-xs fs-15 text-black/65">Deixe esta página ou o cardápio aberto, com a tela ligada. Quando a mesa ficar pronta, o celular toca.</p>
          </>)}
          {vez.status === "chamado" && (<div className="rounded-[28px] p-8 text-white" style={{ background: color }}><Icon name="bell" size={56} className="mx-auto" /><h1 className="mt-4 fs-32 font-extrabold leading-tight">Sua mesa está pronta!</h1><p className="mt-2 fs-17">Vá até a recepção.</p></div>)}
          {!viva && <p className="fs-19 font-bold">{vez.status === "sentou" ? "Bom apetite!" : "Você saiu da fila."}</p>}
          <div className="mt-8 space-y-2.5">
            <Link href={`/r/${slug}`} className="btn h-[52px] w-full fs-16 text-white" style={{ background: vez.status === "chamado" ? "#172033" : color }}><Icon name="cube" size={19} /> Ver o cardápio enquanto isso</Link>
            {viva ? <button type="button" className="btn-ghost h-12 w-full" onClick={async () => { if (!sair) return setSair(true); await api(`/api/r/${slug}/fila`, { body: { sair: vez.id } }).catch(() => {}); fim(); }}>{sair ? "Toque de novo para sair da fila" : "Sair da fila"}</button> : <button type="button" className="btn-ghost h-12 w-full" onClick={fim}>Entrar na fila de novo</button>}
          </div>
        </section>
      ) : !ligada ? (
        <section className="mt-14 text-center"><h1 className="fs-26 font-extrabold">A fila pelo celular está desligada</h1><p className="mt-2 fs-15.5 text-black/65">Fale com a recepção. Você pode ver o cardápio enquanto isso.</p><Link href={`/r/${slug}`} className="btn-dark mt-6 h-12 px-6">Ver o cardápio</Link></section>
      ) : (
        <form onSubmit={entrar} className="mt-8 space-y-5">
          <div><h1 className="fs-32 font-extrabold leading-tight">Entrar na fila</h1><p className="mt-1.5 fs-16 text-black/65">{n == null ? "Acompanhe a sua vez pelo celular." : n === 0 ? "Ninguém esperando agora." : `${n} ${n === 1 ? "grupo esperando" : "grupos esperando"} agora.`}</p></div>
          <div className="flex items-center justify-between rounded-2xl bg-[#efefeb] p-3.5"><span className="fs-16 font-bold">Quantas pessoas?</span><Stepper qty={people} min={1} size="lg" onChange={(q) => setPeople(Math.max(1, Math.min(30, q)))} /></div>
          <div><label className="label" htmlFor="fl-nome">Seu nome</label><input id="fl-nome" className="input h-13" required minLength={2} maxLength={60} autoComplete="given-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><label className="label" htmlFor="fl-fone">WhatsApp (opcional)</label><input id="fl-fone" className="input h-13" inputMode="tel" autoComplete="tel" maxLength={20} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="(11) 99999-9999" /><p className="mt-1.5 fs-13 text-black/60">Só para {casa} avisar que a mesa está pronta. Apagamos depois de 30 dias.</p></div>
          <input tabIndex={-1} aria-hidden autoComplete="off" className="absolute -left-[999rem] h-0 w-0" value={f.site} onChange={(e) => setF({ ...f, site: e.target.value })} />
          {err && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 fs-14 text-red-800">{err}</p>}
          <button disabled={busy} className="btn h-14 w-full fs-17 text-white" style={{ background: color }}>{busy ? "Entrando..." : "Entrar na fila"}</button>
        </form>
      )}
    </main>
  );
}
