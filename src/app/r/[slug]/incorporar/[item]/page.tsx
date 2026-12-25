import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicMenu } from "@/lib/menu";
import Incorporado from "./Incorporado";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Prato em 3D", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ slug: string; item: string }> }) {
  const { slug, item } = await params;
  const menu = await publicMenu(slug);
  const it = menu?.items.find((i) => i.id === item);
  if (!menu || !it?.model) notFound();
  const r = menu.restaurant;
  return <Incorporado slug={slug} casa={r.name} color={r.primary_color} surface={r.surface} item={JSON.parse(JSON.stringify(it))} />;
}
