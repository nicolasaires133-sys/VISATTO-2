"use client";
// Página para experimentar o "Ver na mesa" com os pratos de exemplo, aberta pelo QR ou pelo botão da página inicial.
import Link from "next/link";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import DishViewer from "@/components/DishViewer";
import Logo from "@/components/Logo";
import Icon from "@/components/Icon";
import { CAT_ICON } from "@/lib/catIcons";
import { demoDims, demoFile } from "@/lib/demoModels";
import { PINOS } from "@/lib/pinos";
import { CATEGORIAS, PRATOS } from "@/lib/pratosDemo";

export default function Ver({ params }: { params: Promise<{ prato: string }> }) {
  const { prato } = use(params);
  const router = useRouter();
  const atual = PRATOS[prato] ? prato : "pizza";
  const p = PRATOS[atual];
  const [cat, setCat] = useState(() => CATEGORIAS.find((c) => c.pratos.includes(atual))?.id ?? CATEGORIAS[0].id);
  const aberta = CATEGORIAS.find((c) => c.id === cat) ?? CATEGORIAS[0];
  // dentro da câmera dá para trocar pelos pratos da mesma categoria
  const outros = [atual, ...(CATEGORIAS.find((c) => c.pratos.includes(atual))?.pratos ?? []).filter((k) => k !== atual)].slice(0, 9).map((k) => ({ id: k, name: PRATOS[k].name, glb: demoFile(PRATOS[k].file, "glb"), image: `/demo/mini/${PRATOS[k].file}.webp` }));
  return (
    <main className="mx-auto min-h-dvh max-w-md bg-white px-4 pb-10 pt-5">
      <Link href="/" className="inline-block text-ink"><Logo size={26} /></Link>
      <h1 className="mt-5 text-[28px] font-bold leading-tight">{p.name}</h1>
      <p className="mt-1 text-[15px] text-slate">{p.desc}</p>
      <div className="mt-4">
        <DishViewer arId={atual} arItems={outros} onArExit={(id) => id !== atual && router.push(`/ver/${id}`)} model={{ glb: demoFile(p.file, "glb"), usdz: demoFile(p.file, "usdz"), dims: demoDims(p.file), pins: PINOS[p.file] }} surface={cat === "hamburgueres" || cat === "japonesa" ? "ardosia" : cat === "cafeteria" || cat === "sobremesas" ? "clara" : "madeira"} alt={`${p.name} em 3D`} height={340} hideDims color="#E4572E" arTitle={p.name} arSubtitle="Cardápio de exemplo do Visatto" arAction="Quero no meu restaurante" onArAction={() => router.push("/cadastro")} />
      </div>
      <h2 className="mt-7 text-[18px] font-bold">Escolha outro prato</h2>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Categorias">
        {CATEGORIAS.map((c) => (
          <button key={c.id} type="button" aria-pressed={c.id === cat} onClick={() => setCat(c.id)}
            className={`flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[14px] font-semibold ${c.id === cat ? "bg-ink text-white" : "bg-black/5 text-black/70"}`}>
            <Icon name={CAT_ICON[c.icone]} size={17} /> {c.nome}
          </button>
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-3 gap-x-3 gap-y-4" aria-label={aberta.nome}>
        {aberta.pratos.map((k) => (
          <li key={k}>
            <Link href={`/ver/${k}`} aria-current={k === atual ? "page" : undefined} className="block text-center">
              <img src={`/demo/mini/${PRATOS[k].file}.webp`} alt="" loading="lazy" className={`aspect-square w-full rounded-2xl object-cover ${k === atual ? "ring-2 ring-ink ring-offset-2" : ""}`} />
              <span className="mt-1.5 block text-[13px] font-semibold leading-tight">{PRATOS[k].short ?? PRATOS[k].name}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-8 rounded-2xl bg-cream p-4">
        <p className="text-[15px] font-bold">Quer isso no seu restaurante?</p>
        <p className="mt-1 text-[14px] text-slate">A nossa equipe faz os seus pratos em 3D, sob medida.</p>
        <Link href="/cadastro" className="btn-primary mt-3 h-11 px-4">Criar meu cardápio grátis</Link>
      </div>
    </main>
  );
}
