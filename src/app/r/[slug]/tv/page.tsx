import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { publicMenu } from "@/lib/menu";
import { DEMOS, ensureDemoOnce } from "@/lib/demo";
import Tv from "./Tv";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Cardápio na TV", robots: { index: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0f1420" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let menu = await publicMenu(slug);
  if (!menu && DEMOS.includes(slug)) { await ensureDemoOnce(slug); menu = await publicMenu(slug); }
  if (!menu) notFound();
  return <Tv slug={slug} initial={JSON.parse(JSON.stringify(menu))} />;
}
