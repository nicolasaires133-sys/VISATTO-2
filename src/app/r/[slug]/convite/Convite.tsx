"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import Icon from "@/components/Icon";
import { readable, readableOnDark } from "@/lib/color";
import { OCASIOES, passou, type Convite as C } from "@/lib/convite";
import { brl, type PublicItem } from "@/lib/format";
import { basePrice } from "@/lib/options";
import { isHot } from "@/lib/quente";
import { dataFalada } from "@/lib/reservas";
import type { Superficie } from "@/lib/superficie";
import { Thumb, useMenuTheme } from "../parts";

const DishViewer = dynamic(() => import("@/components/DishViewer"), { ssr: false });

export default function Convite({ slug, c, item, casa }: { slug: string; c: C; item: PublicItem; casa: { name: string; address: string; color: string; tema?: string; estilo: string; surface?: Superficie } }) {
  useMenuTheme(casa.tema);
  const color = readable(casa.color), frase = OCASIOES.find((o) => o.id === c.tipo)!.frase;
  return (
    <main data-estilo={casa.estilo} className="mx-auto min-h-dvh max-w-xl bg-white px-4 pb-10 pt-6" style={{ ["--color-brand" as any]: color, ["--accent-light" as any]: color, ["--accent-dark" as any]: readableOnDark(color) }}>
      <h1 className="text-center fs-28 font-extrabold leading-tight" style={{ textWrap: "balance" }}><span style={{ color: "var(--accent-ink)" }}>{c.de || "Alguém"}</span> {frase}</h1>
      {c.dia && !passou(c) && <p className="mt-2 text-center fs-18 font-semibold first-letter:uppercase">{dataFalada(c.dia)}{c.hora && `, às ${c.hora}`}</p>}
      {passou(c) && <p className="mt-2 text-center fs-15 text-black/65">Este convite era para {dataFalada(c.dia)}. O prato continua no cardápio.</p>}
      <div className="mt-5">
        {item.model ? <DishViewer model={item.model} poster={item.image || undefined} alt={item.name} color={color} height={340} hideDims hot={isHot(item.name)} surface={casa.surface} arText={{ inside: "Toque para ver o que tem no prato" }} /> : <Thumb item={item} className="aspect-[4/3] w-full rounded-2xl" />}
      </div>
      <div className="mt-5 flex items-start justify-between gap-3">
        <div><h2 className="fs-21 font-extrabold leading-tight">{item.name}</h2>{item.description && <p className="mt-1 fs-15 leading-relaxed text-black/65">{item.description}</p>}</div>
        <p className="tnum shrink-0 fs-18 font-bold" style={{ color: "var(--accent-ink)" }}>{brl(basePrice(item))}</p>
      </div>
      <section className="mt-5 rounded-2xl bg-[#efefeb] p-4">
        <p className="fs-16 font-bold">{casa.name}</p>
        {casa.address && <p className="mt-0.5 fs-14.5 text-black/70">{casa.address}</p>}
        {casa.address && <a className="mt-1.5 inline-flex min-h-10 items-center gap-1.5 fs-14.5 font-semibold underline underline-offset-2" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${casa.name} ${casa.address}`)}`} target="_blank" rel="noopener"><Icon name="pin" size={16} /> Como chegar</a>}
      </section>
      <Link href={`/r/${slug}`} className="btn mt-4 h-[52px] w-full fs-16 text-white" style={{ background: color }}>Ver o cardápio inteiro</Link>
    </main>
  );
}
