"use client";
// Pratos de hoje: ligar, desligar e contar porções. Feito para usar com uma mão, no meio do movimento.
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { usePainel } from "../ctx";
import { Notice, PageHead, Switch, Thumb } from "../ui";

type I = { id: string; name: string; image: string; available: boolean; stock: number | null; category: string };
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Estoque() {
  const { toast } = usePainel();
  const [items, setItems] = useState<I[] | null>(null);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const load = () => api("/api/painel/estoque").then((d) => setItems(d.items)).catch((e) => setErr(e.message));
  useEffect(() => {
    load();
    // os pedidos vão baixando a contagem: atualiza sozinho (menos enquanto a pessoa digita)
    const t = setInterval(() => !document.hidden && document.activeElement?.tagName !== "INPUT" && load(), 15000);
    return () => clearInterval(t);
  }, []);
  const groups = useMemo(() => {
    const m = new Map<string, I[]>();
    for (const i of items ?? []) if (norm(i.name).includes(norm(q))) m.set(i.category, [...(m.get(i.category) ?? []), i]);
    return [...m];
  }, [items, q]);

  async function save(i: I, patch: Partial<I>) {
    setErr("");
    setItems((l) => l && l.map((x) => (x.id === i.id ? { ...x, ...patch } : x)));
    try {
      const n = await api("/api/painel/estoque", { method: "PUT", body: { id: i.id, ...patch } });
      setItems((l) => l && l.map((x) => (x.id === i.id ? { ...x, available: n.available, stock: n.stock } : x)));
      toast(!n.available || n.stock === 0 ? `${i.name}: esgotado` : n.stock != null ? `${i.name}: ${n.stock} para hoje` : `${i.name}: à venda`);
    } catch (e: any) {
      setErr(e.message);
      load();
    }
  }
  const sold = (i: I) => !i.available || i.stock === 0;

  return (
    <div className="max-w-3xl">
      <PageHead title="Pratos de hoje" sub="Desligue o que acabou ou conte as porções: ao chegar a zero, o prato aparece como esgotado sozinho." />
      {err && <div className="mt-5" role="alert"><Notice tone="error">{err}</Notice></div>}
      <input className="input mt-6 max-w-sm" type="search" aria-label="Buscar prato" placeholder="Buscar prato" value={q} onChange={(e) => setQ(e.target.value)} />
      {!items ? <div className="skeleton mt-4 h-64 rounded-2xl" aria-busy="true" /> : groups.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-black/15 px-4 py-10 text-center text-[14.5px] text-black/60">{items.length ? "Nenhum prato com esse nome." : "Os pratos do cardápio aparecem aqui."}</p>
      ) : groups.map(([cat, list]) => (
        <section key={cat} className="mt-6">
          <h2 className="mb-2 text-[16px] font-bold">{cat}</h2>
          <ul className="card divide-y divide-line">
            {list.map((i) => (
              <li key={i.id} className="flex items-center gap-3 px-3.5 py-3">
                <Thumb src={i.image} name={i.name} className={`h-12 w-12 shrink-0 rounded-xl ${sold(i) ? "opacity-40" : ""}`} />
                <span className="min-w-0 flex-1">
                  <b className="line-clamp-2 text-[15px] leading-snug">{i.name}</b>
                  {sold(i) && <span className="text-[13px] font-semibold text-red-700">Esgotado</span>}
                </span>
                <label className="shrink-0 text-center text-[12.5px] text-black/60">
                  <span className="block">Porções</span>
                  <input key={`${i.id}:${i.stock}`} className="input tnum h-11 w-[72px] px-2 text-center" inputMode="numeric" placeholder="livre" aria-label={`Porções de ${i.name} hoje`} defaultValue={i.stock ?? ""} maxLength={4}
                    onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                    onBlur={(e) => { const v = e.target.value.replace(/\D/g, ""); const n = v === "" ? null : Number(v); if (n !== i.stock) save(i, { stock: n }); }} />
                </label>
                <Switch on={!sold(i)} onChange={(v) => save(i, { available: v })} label={`${i.name} à venda`} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
