"use client";
// O prato em 3D dentro do site do restaurante (iframe). "Ver na mesa" abre o cardápio, onde a câmera funciona.
import dynamic from "next/dynamic";
import { readable } from "@/lib/color";
import { brl, type PublicItem, type PublicRestaurant } from "@/lib/format";
import { basePrice } from "@/lib/options";

const DishViewer = dynamic(() => import("@/components/DishViewer"), { ssr: false });

export default function Incorporado({ slug, casa, color, surface, item }: { slug: string; casa: string; color: string; surface?: PublicRestaurant["surface"]; item: PublicItem }) {
  return (
    <main className="flex h-dvh flex-col gap-2 bg-white p-2">
      <div className="min-h-0 flex-1 [&>div]:h-full"><DishViewer model={{ ...item.model!, pins: [] }} poster={item.image || undefined} alt={item.name} color={color} height="100%" hideDims showArButton={false} surface={surface} /></div>
      <a href={`/r/${slug}?prato=${item.id}`} target="_blank" rel="noopener" className="btn min-h-12 justify-between px-4 text-[15px] text-white" style={{ background: readable(color) }} aria-label={`Ver ${item.name} no cardápio do ${casa}`}>
        <span className="truncate">{item.name}</span><span className="tnum shrink-0">{brl(basePrice(item))} · Ver na mesa</span>
      </a>
    </main>
  );
}
