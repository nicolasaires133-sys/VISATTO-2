"use client";
// Temas do painel, no mesmo jeito da Argeos: cartões com prévia, claro ou escuro e a troca que se abre em círculo.
// "Da sua marca" sai das cores da logo. A escolha vale para este aparelho.
import { useEffect, useState } from "react";
import { readable } from "./color";
import { emCirculo } from "./circulo";

export type Tema = { id: string; nome: string; desc: string; marca: string; lado: string; fundo: string; realce?: string };
export type Modo = "claro" | "escuro" | "auto";
type Casa = { primary_color?: string; brand2?: string; cover_url?: string };

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mistura = (a: string, b: string, k: number) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(v * k + y[i] * (1 - k)).toString(16).padStart(2, "0")).join(""); };

export function temasDo(r: Casa): Tema[] {
  const c = readable(r.primary_color), c2 = /^#[0-9a-f]{6}$/i.test(r.brand2 || "") ? r.brand2! : mistura(c, "#ffffff", 0.45);
  return [
    { id: "marca", nome: "Da sua marca", desc: "As cores da sua logo", marca: c, lado: mistura(c, "#0c0f16", 0.42), fundo: mistura(c, "#ffffff", 0.05), realce: mistura(c2, "#ffffff", 0.75) },
    { id: "porcelana", nome: "Porcelana", desc: "Claro e limpo", marca: "#cc4a24", lado: "", fundo: "#f6f7f4" },
    { id: "brasa", nome: "Brasa", desc: "Preto e vermelho de forno", marca: "#cf3f1d", lado: "#141414", fundo: "#efeff1", realce: "#ff7a52" },
    { id: "vidro", nome: "Vidro", desc: "Vidro sobre a foto da casa", marca: c, lado: "rgb(14 17 24 / 0.55)", fundo: "#d9d6d2", realce: "#ffffff" },
    { id: "salvia", nome: "Sálvia", desc: "Verde calmo", marca: "#2b7454", lado: "#1d4434", fundo: "#edf2ee", realce: "#8fd6b2" },
    { id: "oceano", nome: "Oceano", desc: "Azul e branco", marca: "#2563b8", lado: "#16345e", fundo: "#ecf1f7", realce: "#8fc0ff" },
    { id: "areia", nome: "Areia", desc: "Bege e café", marca: "#955a34", lado: "#3a2e25", fundo: "#f3efe9", realce: "#e8b48c" },
    { id: "aurora", nome: "Aurora", desc: "Roxo de fim de tarde", marca: "#7440d6", lado: "linear-gradient(180deg, #1b1440, #4a1f5e)", fundo: "#f3f0fa", realce: "#d8b4ff" },
    { id: "lima", nome: "Lima", desc: "Grafite com verde-limão", marca: "#4b7209", lado: "#141714", fundo: "#eef2e6", realce: "#c8f051" },
  ];
}
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };

function aplicar(t: Tema, modo: Modo, r: Casa) {
  const el = document.documentElement, dark = modo === "escuro" || (modo === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  if (dark) el.dataset.theme = "dark"; else delete el.dataset.theme;
  el.dataset.painel = t.id;
  el.dataset.lado = t.lado || dark ? "cor" : "claro";
  const base = t.marca, s = el.style;
  s.setProperty("--color-brand", dark ? mistura(base, "#ffffff", 0.86) : base);
  s.setProperty("--botao", base);
  s.setProperty("--color-brand-dark", mistura(base, "#000000", 0.82));
  s.setProperty("--color-porcelain", t.fundo);
  s.setProperty("--color-cream", t.id === "porcelana" ? "#eff0ec" : mistura(base, "#ffffff", 0.08));
  s.setProperty("--fundo-escuro", mistura(base, "#101216", 0.07));
  s.setProperty("--surface", mistura(base, "#1a1d23", 0.06));
  s.setProperty("--surface-2", mistura(base, "#23262d", 0.08));
  s.setProperty("--lado", t.lado || "#15181e");
  s.setProperty("--realce", t.realce || (dark ? "#ff9a70" : base));
  s.setProperty("--foto-casa", r.cover_url ? `url("${r.cover_url.replace(/["\\]/g, "")}")` : "radial-gradient(at 20% 10%, #f1b28a, transparent 55%), radial-gradient(at 85% 25%, #7d8fc7, transparent 55%), linear-gradient(#53466b, #a7694f)");
}
export function limparTema() {
  const el = document.documentElement;
  delete el.dataset.theme; delete el.dataset.painel; delete el.dataset.lado;
  for (const p of ["--color-brand", "--botao", "--color-brand-dark", "--color-porcelain", "--color-cream", "--fundo-escuro", "--surface", "--surface-2", "--lado", "--realce", "--foto-casa"]) el.style.removeProperty(p);
}
const ouvintes = new Set<() => void>();
export function useTemaPainel(r: Casa | undefined) {
  const [, force] = useState(0);
  const temas = temasDo(r ?? {}), modo = (typeof window === "undefined" ? "claro" : (get("visatto-modo") as Modo)) || "claro";
  // quem já mexeu na cor ou pôs a logo começa com o tema da marca; os outros, com o visual de sempre
  const mexeu = Boolean(r && (r.brand2 || (r as any).logo_url || (r.primary_color && !/^#(cc4a24|e4572e)$/i.test(r.primary_color))));
  const id = (typeof window === "undefined" ? null : get("visatto-tema")) || (mexeu ? "marca" : "porcelana"), atual = temas.find((t) => t.id === id) ?? temas[0];
  useEffect(() => { const f = () => force((n) => n + 1); ouvintes.add(f); return () => { ouvintes.delete(f); }; }, []);
  useEffect(() => {
    if (!r) return;
    aplicar(atual, modo, r);
    const mq = matchMedia("(prefers-color-scheme: dark)"), f = () => aplicar(atual, modo, r);
    mq.addEventListener("change", f);
    // na impressora vale sempre o visual claro
    window.addEventListener("beforeprint", limparTema);
    window.addEventListener("afterprint", f);
    return () => { mq.removeEventListener("change", f); window.removeEventListener("beforeprint", limparTema); window.removeEventListener("afterprint", f); };
  }, [atual.id, modo, r?.primary_color, r?.brand2, r?.cover_url]); // eslint-disable-line react-hooks/exhaustive-deps
  const avisa = () => ouvintes.forEach((f) => f());
  return {
    temas, atual, modo,
    setTema: (v: string, at?: { clientX: number; clientY: number }) => { put("visatto-tema", v); emCirculo(() => { aplicar(temas.find((t) => t.id === v) ?? temas[0], modo, r ?? {}); avisa(); }, at); },
    setModo: (m: Modo, at?: { clientX: number; clientY: number }) => { put("visatto-modo", m); emCirculo(() => { aplicar(atual, m, r ?? {}); avisa(); }, at); },
  };
}
