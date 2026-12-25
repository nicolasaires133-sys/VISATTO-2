import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { lerConvite, OCASIOES } from "@/lib/convite";
import { publicMenu } from "@/lib/menu";
import { dataFalada } from "@/lib/reservas";
import Convite from "./Convite";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string>> };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params, sp = await searchParams, menu = await publicMenu(slug).catch(() => null);
  const it = menu?.items.find((i) => i.id === sp.prato);
  if (!menu || !it) return { title: "Convite" };
  const c = lerConvite(sp), title = `${c.de || "Alguém"} ${OCASIOES.find((o) => o.id === c.tipo)!.frase}`;
  const description = `${menu.restaurant.name}${c.dia ? `, ${dataFalada(c.dia)}${c.hora ? ` às ${c.hora}` : ""}` : ""}. ${it.model ? `Abra e veja ${it.name} na sua mesa, em 3D.` : it.name}`;
  const images = typeof it.image === "string" && it.image && !it.image.startsWith("data:") ? [{ url: it.image, alt: it.name }] : undefined;
  return { title, description, robots: { index: false }, openGraph: { title, description, images, type: "website", locale: "pt_BR" }, twitter: { card: images ? "summary_large_image" : "summary" } };
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params, sp = await searchParams, menu = await publicMenu(slug);
  const it = menu?.items.find((i) => i.id === sp.prato);
  if (!menu || !it) notFound();
  const r = menu.restaurant;
  return <Convite slug={slug} c={lerConvite(sp)} item={JSON.parse(JSON.stringify(it))} casa={{ name: r.name, address: r.address ?? "", color: r.primary_color, tema: r.menu_theme, estilo: r.menu_style || "moderno", surface: r.surface }} />;
}
