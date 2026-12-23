"use client";
// Pedido de demonstração ou de orçamento do 3D. O contato cai na administração.
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import Icon from "@/components/Icon";

export default function Contato() {
  const [f, setF] = useState({ name: "", phone: "", restaurant: "", city: "", message: "", topic: "demonstracao", consent: false, site: "" });
  const [state, setState] = useState<"" | "busy" | "ok">("");
  const [err, setErr] = useState("");
  const [c, setC] = useState({ whatsapp: "", email: "" });
  useEffect(() => {
    api("/api/contato").then(setC).catch(() => {});
    // o botão "Pedir orçamento do 3D" já chega com o assunto marcado
    const pick = () => location.hash === "#contato-3d" && (setF((x) => ({ ...x, topic: "3d" })), document.getElementById("contato")?.scrollIntoView());
    pick();
    window.addEventListener("hashchange", pick);
    return () => window.removeEventListener("hashchange", pick);
  }, []);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  async function send(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setState("busy");
    try {
      await api("/api/interesse", { body: f });
      setState("ok");
    } catch (x: any) {
      setErr(x.message);
      setState("");
    }
  }
  const cls = "h-12 w-full rounded-xl bg-white/[0.07] px-4 text-[16px] text-white ring-1 ring-white/20 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#ff7a4d]";
  const field = (id: "name" | "phone" | "restaurant" | "city", label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`i-${id}`} className="mb-1.5 block text-[14.5px] font-semibold text-white/80">{label}</label>
      <input id={`i-${id}`} className={cls} maxLength={80} value={f[id]} onChange={(e) => set({ [id]: e.target.value })} {...extra} />
    </div>
  );
  return (
    <section id="contato" className="relative scroll-mt-16 py-24 md:py-32">
      <div className="relative mx-auto grid max-w-[1200px] gap-10 px-5 md:grid-cols-[0.9fr_1.1fr] md:px-8">
        <div>
          <h2 className="cine-title text-[clamp(40px,5vw,72px)] leading-[0.95]">Quer ver com a gente?</h2>
          <p className="mt-5 max-w-sm text-[17px] leading-relaxed text-white/65">Deixe seu WhatsApp. Mostramos o cardápio com os seus pratos e tiramos as dúvidas. O orçamento do 3D também é por aqui.</p>
          {(c.whatsapp || c.email) && (
            <div className="mt-7 space-y-3 text-[16px]">
              {c.whatsapp && <a className="cine-btn-ghost" href={`https://wa.me/${c.whatsapp}?text=${encodeURIComponent("Olá! Vi o site da Visatto e quero saber mais.")}`} target="_blank" rel="noopener"><Icon name="chat" size={18} /> Falar agora no WhatsApp</a>}
              {c.email && <p className="text-white/65">ou <a className="underline underline-offset-4 hover:text-white" href={`mailto:${c.email}`}>{c.email}</a></p>}
            </div>
          )}
        </div>
        {state === "ok" ? (
          <div role="status" className="cine-card self-start rounded-[26px] p-8">
            <Icon name="check" size={34} stroke={2.4} className="text-[#ff7a4d]" />
            <p className="mt-4 text-[22px] font-bold">Recebemos seu contato, {f.name.split(" ")[0]}.</p>
            <p className="mt-2 text-[16px] text-white/65">Vamos chamar você no WhatsApp. Se quiser adiantar, crie a conta e teste por 7 dias.</p>
            <Link href="/cadastro" className="cine-btn mt-6">Criar conta grátis</Link>
          </div>
        ) : (
          <form onSubmit={send} className="cine-card space-y-4 rounded-[26px] p-6 md:p-8">
            <fieldset>
              <legend className="mb-1.5 text-[14.5px] font-semibold text-white/80">O que você quer?</legend>
              <div className="grid grid-cols-2 gap-2">
                {[["demonstracao", "Uma demonstração"], ["3d", "Orçamento do 3D"]].map(([k, l]) => (
                  <label key={k} className={`grid min-h-12 cursor-pointer place-items-center rounded-xl px-3 text-center text-[15px] font-semibold ring-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#ff7a4d] ${f.topic === k ? "bg-white text-[#07090d] ring-white" : "text-white/80 ring-white/20"}`}>
                    <input type="radio" name="assunto" className="sr-only" checked={f.topic === k} onChange={() => set({ topic: k })} />{l}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("name", "Seu nome", { autoComplete: "name", required: true })}
              {field("phone", "WhatsApp com DDD", { autoComplete: "tel", inputMode: "tel", maxLength: 20, required: true })}
              {field("restaurant", "Restaurante", { autoComplete: "organization" })}
              {field("city", "Cidade", { autoComplete: "address-level2" })}
            </div>
            <div>
              <label htmlFor="i-msg" className="mb-1.5 block text-[14.5px] font-semibold text-white/80">Quer contar algo? (opcional)</label>
              <textarea id="i-msg" rows={3} maxLength={500} className={`${cls} h-auto py-3`} value={f.message} onChange={(e) => set({ message: e.target.value })} />
            </div>
            <input tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" value={f.site} onChange={(e) => set({ site: e.target.value })} />
            <label className="flex items-start gap-3 text-[14.5px] text-white/70">
              <input type="checkbox" required className="mt-0.5 h-5 w-5 shrink-0 accent-[#cf4520]" checked={f.consent} onChange={(e) => set({ consent: e.target.checked })} />
              <span>Podem falar comigo pelo WhatsApp sobre este pedido. Veja a <Link href="/privacidade" className="underline underline-offset-2">Política de Privacidade</Link>.</span>
            </label>
            {err && <p role="alert" className="rounded-xl bg-red-500/15 px-4 py-3 text-[15px] text-red-100">{err}</p>}
            <button className="cine-btn w-full" disabled={state === "busy"}>{state === "busy" ? "Enviando..." : "Quero que me chamem"}</button>
          </form>
        )}
      </div>
    </section>
  );
}
