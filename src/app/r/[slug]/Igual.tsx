"use client";
// Depois que o prato chega: veio igual ao 3D? A resposta vira o selo do prato no cardápio.
import { useState } from "react";
import Icon from "@/components/Icon";
import { api } from "@/lib/client";
import { useFrases } from "./frases";

type P = { id: string; name: string; same: boolean | null };
export default function Igual({ slug, order, items, color }: { slug: string; order: string; items: P[]; color: string }) {
  const [L] = useFrases();
  const [r, setR] = useState<Record<string, boolean | null>>(() => Object.fromEntries(items.map((i) => [i.id, i.same])));
  const [err, setErr] = useState("");
  if (!items.length) return null;
  async function vota(id: string, igual: boolean) {
    const old = r[id];
    setR((x) => ({ ...x, [id]: igual })); setErr("");
    try { await api(`/api/r/${slug}/igual`, { body: { order, item: id, igual } }); } catch (e: any) { setR((x) => ({ ...x, [id]: old })); setErr(e.message); }
  }
  return (
    <section className="mt-7 rounded-2xl bg-[#efefeb] p-4" aria-label="Igual ao 3D">
      <h3 className="fs-16 font-bold">{L("Chegou igual ao 3D?")}</h3>
      <p className="mt-0.5 fs-14 text-black/65">{L("Sua resposta aparece para os próximos clientes, sem o seu nome.")}</p>
      <ul className="mt-3 space-y-2">
        {items.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-white p-3">
            <span className="min-w-0 flex-1 basis-36 fs-15 font-semibold">{i.name}</span>
            <span className="flex gap-2">
              {([[true, "Igual", "check"], [false, "Diferente", "close"]] as const).map(([v, l, ic]) => <button key={l} type="button" aria-pressed={r[i.id] === v} aria-label={`${i.name}: ${L(l)}`} onClick={() => vota(i.id, v)} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 fs-14 font-semibold ${r[i.id] === v ? "text-white" : "bg-black/[0.06] text-black/75"}`} style={r[i.id] === v ? { background: v ? color : "#172033" } : undefined}><Icon name={ic} size={15} stroke={2.4} /> {L(l)}</button>)}
            </span>
          </li>
        ))}
      </ul>
      {Object.values(r).some((v) => v != null) && <p role="status" className="mt-2.5 fs-14 font-semibold">{L("Obrigado! Isso ajuda quem vai pedir depois.")}</p>}
      {err && <p role="alert" className="mt-2 fs-14 text-red-800">{err}</p>}
    </section>
  );
}
