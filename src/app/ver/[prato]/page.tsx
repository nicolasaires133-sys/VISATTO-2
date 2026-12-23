"use client";
// Página para experimentar o "Ver na mesa" com os pratos de exemplo, aberta pelo QR ou pelo botão da página inicial.
import Link from "next/link";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import DishViewer from "@/components/DishViewer";
import Logo from "@/components/Logo";
import Icon from "@/components/Icon";
import { CAT_ICON } from "@/lib/catIcons";
import { demoDims, demoFile, type DemoModel } from "@/lib/demoModels";

type Prato = { file: DemoModel; name: string; short?: string; desc: string };
const P = (file: DemoModel, name: string, short: string, desc: string): Prato => ({ file, name, short, desc });
const PRATOS: Record<string, Prato> = {
  pizza: P("pizza", "Pizza Calabresa Grande", "Calabresa", "Calabresa artesanal, cebola roxa, muçarela e orégano."),
  mussarela: P("pizza-mussarela", "Pizza Mussarela", "Mussarela", "Muçarela, rodelas de tomate, azeitona e orégano."),
  "frango-catupiry": P("pizza-frango-catupiry", "Pizza Frango com Catupiry", "Frango c/ Catupiry", "Frango desfiado, Catupiry original e orégano."),
  portuguesa: P("pizza-portuguesa", "Pizza Portuguesa", "Portuguesa", "Presunto, ovo, cebola, ervilha, azeitona e muçarela."),
  "bacon-cheddar": P("pizza-bacon-cheddar", "Pizza Bacon com Cheddar", "Bacon c/ Cheddar", "Muçarela, bacon crocante e fios de cheddar."),
  "frango-bacon": P("pizza-frango-bacon", "Pizza Frango com Bacon", "Frango c/ Bacon", "Frango desfiado, bacon crocante e muçarela."),
  pepperoni: P("pizza-pepperoni", "Pizza Pepperoni", "Pepperoni", "Pepperoni fatiado, muçarela e molho de tomate."),
  margherita: P("pizza-margherita", "Pizza Margherita", "Margherita", "Molho de tomate, muçarela de búfala e manjericão."),
  "quatro-queijos": P("pizza-quatro-queijos", "Pizza Quatro Queijos", "4 Queijos", "Muçarela, gorgonzola, parmesão e catupiry."),
  brigadeiro: P("pizza-brigadeiro", "Pizza de Brigadeiro", "Brigadeiro", "Chocolate cremoso, granulado e brigadeiros."),
  "x-burger": P("burger-x-burger", "X-Burger", "X-Burger", "Pão com gergelim, hambúrguer e queijo derretido."),
  "x-salada": P("burger-x-salada", "X-Salada", "X-Salada", "Hambúrguer, queijo, alface, tomate e maionese."),
  "x-egg": P("burger-x-egg", "X-Egg", "X-Egg", "Hambúrguer, queijo e ovo frito."),
  "x-bacon": P("burger-x-bacon", "X-Bacon", "X-Bacon", "Hambúrguer, queijo e bacon crocante."),
  "x-tudo": P("burger-x-tudo", "X-Tudo", "X-Tudo", "Hambúrguer, queijo, presunto, ovo, bacon, alface e tomate."),
  lasanha: P("lasanha", "Lasanha à Bolonhesa", "Lasanha", "Massa fresca, ragu de carne, bechamel e parmesão gratinado."),
  shawarma: P("shawarma", "Shawarma de Frango", "Shawarma", "Pão sírio, frango grelhado, cebola roxa, pepino, tomate e alface."),
  cappuccino: P("cappuccino", "Cappuccino Cremoso", "Cappuccino", "Espresso, leite vaporizado e espuma cremosa."),
  espresso: P("cafe-espresso", "Café Espresso", "Espresso", "Grãos especiais, com crema densa."),
  "pao-de-queijo": P("pao-de-queijo", "Pão de Queijo", "Pão de Queijo", "Casquinha crocante e miolo macio."),
  croissant: P("croissant", "Croissant de Manteiga", "Croissant", "Massa folhada com manteiga de verdade."),
  coxinha: P("coxinha", "Coxinha de Frango", "Coxinha", "Frango desfiado e casquinha crocante."),
  "misto-quente": P("misto-quente", "Misto Quente", "Misto Quente", "Presunto e queijo derretido no pão na chapa."),
  "pao-na-chapa": P("pao-na-chapa", "Pão na Chapa", "Pão na Chapa", "Pão francês dourado na manteiga."),
  "bolo-cenoura": P("bolo-cenoura", "Bolo de Cenoura com Chocolate", "Bolo de Cenoura", "Fatia alta com cobertura de brigadeiro."),
  cheesecake: P("cheesecake", "Cheesecake de Frutas Vermelhas", "Cheesecake", "Base crocante, creme de queijo e calda de frutas."),
  cookies: P("cookies", "Cookies com Gotas de Chocolate", "Cookies", "Crocantes por fora, macios por dentro."),
  acai: P("acai", "Açaí 500 ml", "Açaí", "Açaí com banana, granola, morango e leite condensado."),
  pudim: P("pudim", "Pudim de Leite", "Pudim", "Fatia cremosa com calda de caramelo."),
  brownie: P("brownie", "Brownie com Sorvete", "Brownie", "Brownie de chocolate, sorvete de creme e calda quente."),
  tiramisu: P("tiramisu", "Tiramisù da Casa", "Tiramisù", "Mascarpone, café espresso, biscoito champagne e cacau."),
  pannacotta: P("pannacotta", "Panna Cotta", "Panna Cotta", "Creme de baunilha com calda e frutas vermelhas."),
};

// a ordem aqui é a ordem na tela; todo prato de PRATOS precisa estar em uma categoria
const CATEGORIAS: { id: string; nome: string; icone: string; pratos: string[] }[] = [
  { id: "pizzas", nome: "Pizzas", icone: "pizza", pratos: ["pizza", "margherita", "mussarela", "frango-catupiry", "portuguesa", "pepperoni", "quatro-queijos", "bacon-cheddar", "frango-bacon", "brigadeiro"] },
  { id: "hamburgueres", nome: "Hambúrgueres", icone: "burger", pratos: ["x-burger", "x-salada", "x-egg", "x-bacon", "x-tudo"] },
  { id: "cafeteria", nome: "Cafeteria", icone: "cafe", pratos: ["espresso", "cappuccino", "pao-de-queijo", "croissant", "coxinha", "misto-quente", "pao-na-chapa", "bolo-cenoura", "cheesecake", "cookies"] },
  { id: "pratos", nome: "Pratos", icone: "prato", pratos: ["lasanha", "shawarma"] },
  { id: "sobremesas", nome: "Sobremesas", icone: "sobremesa", pratos: ["acai", "pudim", "brownie", "tiramisu", "pannacotta"] },
];

export default function Ver({ params }: { params: Promise<{ prato: string }> }) {
  const { prato } = use(params);
  const router = useRouter();
  const atual = PRATOS[prato] ? prato : "pizza";
  const p = PRATOS[atual];
  const [cat, setCat] = useState(() => CATEGORIAS.find((c) => c.pratos.includes(atual))?.id ?? CATEGORIAS[0].id);
  const aberta = CATEGORIAS.find((c) => c.id === cat) ?? CATEGORIAS[0];
  return (
    <main className="mx-auto min-h-dvh max-w-md bg-white px-4 pb-10 pt-5">
      <Link href="/" className="inline-block text-ink"><Logo size={26} /></Link>
      <h1 className="mt-5 text-[28px] font-bold leading-tight">{p.name}</h1>
      <p className="mt-1 text-[15px] text-slate">{p.desc}</p>
      <div className="mt-4">
        <DishViewer model={{ glb: demoFile(p.file, "glb"), usdz: demoFile(p.file, "usdz"), dims: demoDims(p.file) }} alt={`${p.name} em 3D`} height={340} hideDims color="#E4572E" arTitle={p.name} arSubtitle="Cardápio de exemplo do Visatto" arAction="Quero no meu restaurante" onArAction={() => router.push("/cadastro")} />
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
              <img src={demoFile(PRATOS[k].file, "jpg")} alt="" loading="lazy" className={`aspect-square w-full rounded-2xl object-cover ${k === atual ? "ring-2 ring-ink ring-offset-2" : ""}`} />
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
