"use client";
// Área da equipe: escolher o restaurante, ver quem pediu 3D, enviar o arquivo e publicar.
import { useCallback, useEffect, useState } from "react";
import { api, setTeamMode } from "@/lib/client";
import Icon from "@/components/Icon";
import { Dialog, Notice, PageHead, Thumb } from "../ui";
import ModelStudio from "../cardapio/ModelStudio";

type Rest = { id: string; name: string; slug: string; items: number; models: number; requests: number };
type Item = { id: string; name: string; image: string; category: string | null; model_status: string; model_published: boolean; model_requested_at: string | null };

export default function Equipe() {
  const [list, setList] = useState<Rest[] | null>(null);
  const [off, setOff] = useState("");
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<{ restaurant: Rest; items: Item[] } | null>(null);
  const [item, setItem] = useState<Item | null>(null);

  const load = useCallback(() => api("/api/painel/equipe").then((d) => (d.off ? setOff(d.account) : setList(d.restaurants))).catch((e) => setErr(e.message)), []);
  const open = useCallback((id: string) => api(`/api/painel/equipe?r=${id}`).then(setSel).catch((e) => setErr(e.message)), []);
  useEffect(() => {
    setTeamMode(true);
    load();
    return () => setTeamMode(false);
  }, [load]);

  if (err) return <Notice tone="error">{err}</Notice>;
  if (off)
    return (
      <div className="max-w-xl">
        <PageHead title="Área da equipe" sub="Aqui a equipe publica o 3D em qualquer restaurante. Ela ainda está desligada." />
        <div className="card mt-6 space-y-3 p-5 text-[15px]">
          <p>Para ligar, na Vercel, abra <b>Settings</b> e depois <b>Environment Variables</b>. Crie a variável <b>ADMIN_ACCOUNTS</b> com o código desta conta e publique de novo:</p>
          <input readOnly aria-label="Código desta conta" className="input font-mono" value={off} onFocus={(e) => e.target.select()} />
          <p className="text-[13.5px] text-black/60">Use uma conta só da equipe, com senha forte: ela poderá trocar o 3D de todos os restaurantes.</p>
        </div>
      </div>
    );
  if (!list) return <div className="skeleton h-64 rounded-2xl" aria-busy="true" />;

  const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (sel)
    return (
      <div>
        <button onClick={() => { setSel(null); load(); }} className="mb-3 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-slate"><Icon name="left" size={15} /> Restaurantes</button>
        <PageHead title={sel.restaurant.name} sub="Toque em um prato para enviar o arquivo 3D, conferir o tamanho e publicar.">
          <a href={`/r/${sel.restaurant.slug}`} target="_blank" rel="noopener" className="btn-ghost">Ver cardápio <Icon name="external" size={15} /></a>
        </PageHead>
        <ul className="card mt-6 divide-y divide-line">
          {sel.items.length === 0 && <li className="p-6 text-center text-black/60">Este restaurante ainda não tem pratos.</li>}
          {sel.items.map((i) => (
            <li key={i.id}>
              <button onClick={() => setItem(i)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-black/[0.02]">
                <Thumb src={i.image} name={i.name} className="h-12 w-12 shrink-0 rounded-xl" />
                <span className="min-w-0 flex-1"><b className="block truncate text-[15px]">{i.name}</b><span className="text-[13px] text-black/60">{i.category || "Sem categoria"}</span></span>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12.5px] font-bold ${i.model_published ? "bg-emerald-100 text-emerald-900" : i.model_requested_at ? "bg-amber-100 text-amber-900" : "bg-black/[0.05] text-black/60"}`}>
                  {i.model_published ? "Publicado" : i.model_status === "revisar" ? "Conferir" : i.model_requested_at ? "Pediu 3D" : "Sem 3D"}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {item && (
          <Dialog label={`3D de ${item.name}`} onClose={() => setItem(null)} wide>
            <div className="flex items-center justify-between gap-3 border-b border-line p-5">
              <h2 className="min-w-0 truncate text-[19px] font-extrabold">{item.name}</h2>
              <button onClick={() => setItem(null)} aria-label="Fechar" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/[0.05]"><Icon name="close" size={18} /></button>
            </div>
            <div className="overflow-y-auto p-5">
              <ModelStudio team slug={sel.restaurant.slug} itemId={item.id} itemName={item.name} image={item.image || undefined} onChanged={() => open(sel.restaurant.id)} />
            </div>
          </Dialog>
        )}
      </div>
    );

  const shown = list.filter((r) => norm(r.name).includes(norm(q)));
  return (
    <div>
      <PageHead title="Área da equipe" sub={`${list.length} restaurantes, ${list.reduce((s, r) => s + r.requests, 0)} pedidos de 3D em aberto.`} />
      <input className="input mt-6 max-w-sm" aria-label="Buscar restaurante" placeholder="Buscar restaurante" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="card mt-4 divide-y divide-line">
        {shown.length === 0 && <li className="p-6 text-center text-black/60">Nenhum restaurante com esse nome.</li>}
        {shown.map((r) => (
          <li key={r.id}>
            <button onClick={() => open(r.id)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-black/[0.02]">
              <span className="min-w-0 flex-1"><b className="block truncate text-[15.5px]">{r.name}</b><span className="text-[13px] text-black/60">{r.items} pratos, {r.models} com 3D</span></span>
              {r.requests > 0 && <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[12.5px] font-bold text-amber-900">{r.requests} {r.requests === 1 ? "pedido" : "pedidos"} de 3D</span>}
              <Icon name="right" size={17} className="text-black/40" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
