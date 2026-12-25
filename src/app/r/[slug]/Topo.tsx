"use client";
// Topo com a cara da casa nas telas de depois do pedido (acompanhar e conta): mesma cor, letra e logo do cardápio.
import Link from "next/link";
import Icon from "@/components/Icon";
import { readable, readableOnDark } from "@/lib/color";
import { mini } from "./parts";

export type Casa = { name: string; primary_color?: string; brand2?: string; logo_url?: string; cover_url?: string; menu_style?: string; menu_ui?: string };
export const casaProps = (r: Casa) => {
  const c = readable(r.primary_color);
  return { "data-estilo": r.menu_style || "moderno", style: { ["--color-brand" as any]: c, ["--accent-light" as any]: c, ["--accent-dark" as any]: readableOnDark(c), ["--cor2" as any]: r.brand2 || `color-mix(in srgb, ${c} 55%, white)` } };
};

export default function Topo({ r, back, backLabel, sub, right, children }: { r: Casa; back: string; backLabel: string; sub: string; right?: React.ReactNode; children: React.ReactNode }) {
  const c = readable(r.primary_color);
  return (
    <header className="relative overflow-hidden rounded-b-[30px] px-5 pb-6 pt-4" style={{ background: c, color: "#fff", borderBottom: "5px solid var(--cor2)" }}>
      {r.cover_url && <img src={mini(r.cover_url)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity" />}
      <div className="relative">
        <div className="flex items-center gap-3">
          <Link href={back} aria-label={backLabel} className="-ml-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full" style={{ background: "rgb(0 0 0 / .22)" }}><Icon name="left" size={20} stroke={2.2} /></Link>
          {r.logo_url ? <img src={r.logo_url} alt="" className="h-11 w-11 shrink-0 rounded-[14px] object-cover" style={{ background: "#fff" }} /> : <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] font-display fs-20 font-extrabold" style={{ background: "#fff", color: c }}>{r.name.trim().charAt(0).toUpperCase()}</span>}
          <span className="min-w-0 flex-1"><b className="block truncate fs-16 leading-tight">{r.name}</b><span className="block truncate fs-13.5">{sub}</span></span>
          {right}
        </div>
        {children}
      </div>
    </header>
  );
}
