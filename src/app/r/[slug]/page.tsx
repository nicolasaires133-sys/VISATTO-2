import type { Metadata, Viewport } from "next";
import { cache } from "react";
import { after } from "next/server";
import { notFound } from "next/navigation";
import CustomerApp from "./CustomerApp";
import { publicMenu, wifiOf } from "@/lib/menu";
import { lerInterface } from "@/lib/interfaces";
import { lerPrevia } from "@/lib/previa";
import { ensureDemoOnce, DEMOS } from "@/lib/demo";

export const dynamic = "force-dynamic";

// o título da página e a página usam o mesmo cardápio: lê do banco uma vez só por visita
const menuOf = cache((slug: string) => publicMenu(slug));

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mesa?: string; modo?: string; prato?: string; equipe?: string; totem?: string; casa?: string; cor?: string; ui?: string; ver?: string }>;
};

// Título e descrição que aparecem quando o link do cardápio é colado no WhatsApp ou no Instagram
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { prato, casa, cor } = await searchParams;
  let menu = await menuOf(slug).catch(() => null);
  if (!menu && DEMOS.includes(slug)) { await ensureDemoOnce(slug); menu = await publicMenu(slug).catch(() => null); }
  if (!menu) return { title: "Cardápio não encontrado" };
  const previa = DEMOS.includes(slug) ? lerPrevia(casa, cor) : null;
  if (previa) return { title: `Prévia: ${previa.casa}`, description: "Prévia do cardápio digital com pratos em 3D, feita com o Visatto. Os pratos são de exemplo.", robots: { index: false }, openGraph: { title: `${previa.casa}: prévia do cardápio em 3D`, description: "Abra no celular e veja um prato na sua mesa. Os pratos são de exemplo.", type: "website", locale: "pt_BR", images: menu.restaurant.cover_url ? [{ url: menu.restaurant.cover_url }] : undefined } };
  const r = menu.restaurant;
  const with3d = menu.items.filter((i) => i.model).length;
  const description = with3d
    ? `Veja os pratos do ${r.name} na sua mesa, em tamanho real, pela câmera do celular. Peça direto pelo cardápio.`
    : `Cardápio do ${r.name}. Veja os pratos e peça direto pelo celular.`;
  // link de um prato (botão Compartilhar): a prévia mostra o prato, a foto e o preço
  const dish = prato ? menu.items.find((i) => i.id === prato) : null;
  if (dish) {
    const t = `${dish.name} · ${r.name}`;
    const d = `${(dish.price_cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}${dish.model ? " · veja na sua mesa, em tamanho real, pela câmera do celular" : ""}. ${dish.description || ""}`.trim();
    const img = typeof dish.image === "string" && dish.image && !dish.image.startsWith("data:") ? [{ url: dish.image, width: 800, height: 800, alt: dish.name }] : undefined;
    return { title: t, description: d, openGraph: { title: t, description: d, type: "website", locale: "pt_BR", images: img }, twitter: { card: img ? "summary_large_image" : "summary", title: t, description: d } };
  }
  // ao mandar o link no WhatsApp, a prévia mostra a capa da loja ou um prato em destaque
  const cover = [r.cover_url, ...menu.items.filter((i) => i.featured).map((i) => i.image), ...menu.items.map((i) => i.image)].find((x) => typeof x === "string" && x && !x.startsWith("data:"));
  return {
    title: `${r.name} · Cardápio`,
    description,
    openGraph: { title: `${r.name} · Cardápio`, description, type: "website", locale: "pt_BR", images: cover ? [{ url: cover, alt: r.name }] : undefined },
    twitter: { card: cover ? "summary_large_image" : "summary" },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default async function Page(props: Props) {
  const { slug } = await props.params;
  const sp = await props.searchParams;
  let menu = await menuOf(slug);
  if (DEMOS.includes(slug)) {
    // cardápio de exemplo: cria na primeira visita; depois só confere as novidades quando a página já foi entregue
    if (menu) after(() => ensureDemoOnce(slug));
    else {
      await ensureDemoOnce(slug);
      menu = await publicMenu(slug);
    }
  }
  if (!menu) notFound();
  const mesa = String(sp.mesa ?? "").slice(0, 20);
  const wifi = mesa && menu.restaurant.dine_in_enabled ? await wifiOf(slug) : null;
  // prévia com o nome de quem está conhecendo o Visatto: só nos exemplos, só neste link
  const previa = DEMOS.includes(slug) ? lerPrevia(sp.casa, sp.cor) : null;
  if (previa) Object.assign(menu.restaurant, { name: previa.casa, address: "", logo_url: "", ...(previa.cor ? { primary_color: previa.cor } : {}) });
  if (previa && sp.ui) Object.assign(menu.restaurant, { menu_ui: lerInterface(sp.ui), brand2: "", ...(sp.ui === "revista" && menu.restaurant.menu_style === "moderno" ? { menu_style: "elegante" } : {}) });
  return <CustomerApp olhar={sp.ver === "painel"} previa={previa} wifi={wifi} slug={slug} mesa={mesa} modo={sp.modo ?? ""} prato={sp.prato ?? ""} equipe={sp.equipe === "1" && !!mesa} totem={sp.totem === "1" && !!mesa} initial={JSON.parse(JSON.stringify(menu))} />;
}
