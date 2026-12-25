"use client";
// Enquanto a cozinha prepara: o prato pedido em 3D, na própria tela de acompanhamento.
// O 3D só carrega quando a pessoa toca, para não gastar a internet de quem só quer ver o andamento.
import dynamic from "next/dynamic";
import { useState } from "react";
import Icon from "@/components/Icon";
import { api } from "@/lib/client";
import type { Lang } from "@/lib/sell";
import type { L } from "./frases";

const DishViewer = dynamic(() => import("@/components/DishViewer"), { ssr: false });
type Prato = { item_id: string; name: string; image?: string };

export default function EmEspera({ slug, pratos, color, L, lang }: { slug: string; pratos: Prato[]; color: string; L: L; lang: Lang }) {
  const [k, setK] = useState(0);
  const [menu, setMenu] = useState<{ surface?: any; items: any[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const p = pratos[k], it = menu?.items.find((i) => i.id === p.item_id);
  async function abrir(i: number) {
    setK(i);
    if (menu) return;
    setBusy(true);
    try { const d = await api<any>(`/api/r/${slug}`); setMenu({ surface: d.restaurant.surface, items: d.items }); } catch {}
    setBusy(false);
  }
  return (
    <section className="mt-6" aria-label={L("Enquanto espera, veja o seu prato em 3D")}>
      <h3 className="fs-18 font-bold">{L("Enquanto espera, veja o seu prato em 3D")}</h3>
      <p className="mt-0.5 fs-14 text-black/60">{L("Gire, chegue perto e coloque na sua mesa pela câmera.")}</p>
      <div className="mt-3">
        {it?.model ? (
          <DishViewer key={it.id} model={it.model} poster={it.image || undefined} alt={p.name} color={color} height={290} hideDims surface={menu?.surface} lang={lang} arTitle={p.name} arId={it.id} />
        ) : (
          <button type="button" onClick={() => abrir(k)} disabled={busy} className="group relative block h-[220px] w-full overflow-hidden rounded-2xl bg-[#efe6d9] text-left">
            {p.image && <img src={p.image} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
            <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <span className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 text-white"><b className="min-w-0 truncate fs-17">{p.name}</b><span className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 fs-15 font-bold" style={{ background: "#fff", color: "#172033" }}><Icon name="cube" size={18} stroke={2} /> {busy ? L("Abrindo...") : L("Ver em 3D")}</span></span>
          </button>
        )}
      </div>
      {pratos.length > 1 && (
        <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto pb-1" role="radiogroup" aria-label={L("Seu pedido")}>
          {pratos.map((x, i) => (
            <button key={x.item_id} type="button" role="radio" aria-checked={i === k} onClick={() => abrir(i)} className="flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-black/[0.05] py-1 pl-1 pr-3.5 fs-14 font-semibold" style={i === k ? { boxShadow: `inset 0 0 0 2px ${color}` } : undefined}>
              {x.image && <img src={x.image} alt="" className="h-10 w-10 rounded-full object-cover" />}{x.name}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
