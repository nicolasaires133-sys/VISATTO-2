"use client";
import Icon from "@/components/Icon";
import { useTemaPainel, type Modo } from "@/lib/temaPainel";
import { usePainel } from "./ctx";

export function TemaBolinhas({ escuro = false }: { escuro?: boolean }) {
  const { restaurant } = usePainel();
  const { temas, atual, setTema } = useTemaPainel(restaurant);
  return (
    <div role="radiogroup" aria-label="Tema do painel" className="flex flex-wrap gap-2">
      {temas.map((t) => (
        <button key={t.id} type="button" role="radio" aria-checked={atual.id === t.id} aria-label={t.nome} title={t.nome} onClick={(e) => setTema(t.id, e)} className="h-7 w-7 shrink-0 rounded-full transition-transform hover:scale-110" style={{ background: `linear-gradient(135deg, ${t.marca} 50%, ${t.id === "vidro" ? "#c9c5c0" : t.lado.startsWith("linear") ? "#4a1f5e" : t.lado || "#ffffff"} 50%)`, boxShadow: atual.id === t.id ? `0 0 0 2px ${escuro ? "#1a1d23" : "#fff"}, 0 0 0 4px var(--realce)` : "inset 0 0 0 1px rgb(127 127 127 / .45)" }} />
      ))}
    </div>
  );
}
export function ModoBotao({ className = "" }: { className?: string }) {
  const { restaurant } = usePainel();
  const { modo, setModo } = useTemaPainel(restaurant);
  const dark = modo === "escuro";
  return <button type="button" onClick={(e) => setModo(dark ? "claro" : "escuro", e)} aria-label={dark ? "Mudar para o modo claro" : "Mudar para o modo escuro"} className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${className}`}><Icon name={dark ? "sun" : "moon"} size={18} /></button>;
}
export function TemaCartoes() {
  const { restaurant } = usePainel();
  const { temas, atual, modo, setTema, setModo } = useTemaPainel(restaurant);
  return (
    <div className="space-y-4">
      <div className="flex w-fit rounded-xl bg-black/[0.05] p-1 text-[14px] font-semibold" role="radiogroup" aria-label="Claro ou escuro">
        {([["claro", "Claro"], ["escuro", "Escuro"], ["auto", "Automático"]] as [Modo, string][]).map(([m, l]) => <button key={m} type="button" role="radio" aria-checked={modo === m} onClick={(e) => setModo(m, e)} className={`min-h-10 rounded-lg px-3.5 ${modo === m ? "bg-white shadow-sm" : "text-black/60"}`}>{l}</button>)}
      </div>
      <div role="radiogroup" aria-label="Tema do painel" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {temas.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={atual.id === t.id} onClick={(e) => setTema(t.id, e)} className={`min-w-0 overflow-hidden rounded-2xl text-left ring-1 transition active:scale-[0.98] ${atual.id === t.id ? "ring-2 ring-brand" : "ring-black/10"}`}>
            <span aria-hidden className="relative block h-[74px] overflow-hidden" style={{ background: t.id === "vidro" ? "var(--foto-casa) center/cover" : t.fundo }}>
              <i className="absolute inset-y-0 left-0 w-[27%]" style={{ background: t.lado || "#ffffff" }} />
              <i className="absolute left-[4%] top-3 h-1.5 w-[17%] rounded-full" style={{ background: t.realce || t.marca }} />
              <i className="absolute left-[4%] top-6 h-1.5 w-[13%] rounded-full" style={{ background: t.lado ? "#ffffff66" : "#17203333" }} />
              <i className="absolute left-[34%] top-3 h-2 w-[30%] rounded-full" style={{ background: t.marca }} />
              <i className="absolute bottom-3 left-[34%] right-[7%] top-7 rounded-lg shadow-sm" style={{ background: t.id === "vidro" ? "#ffffffb8" : "#fff" }} />
            </span>
            <span className="block px-3 pb-2.5 pt-2"><b className="block truncate text-[14.5px]">{t.nome}</b><span className="block text-[12.5px] leading-snug text-black/60">{t.desc}</span></span>
          </button>
        ))}
      </div>
    </div>
  );
}
