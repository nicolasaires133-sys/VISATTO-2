import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { restaurantBySlug } from "@/lib/menu";
import { lerReserva } from "@/lib/reservas";
import Fila from "./Fila";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Fila de espera", robots: { index: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await restaurantBySlug(slug);
  if (!r) notFound();
  return <Fila slug={slug} casa={r.name} cor={r.primary_color} tema={r.menu_theme} estilo={r.menu_style || "moderno"} logo={r.logo_url || ""} ligada={lerReserva(r.booking).fila} />;
}
