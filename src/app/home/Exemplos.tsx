// Um cardápio de exemplo para cada tipo de casa: a pessoa abre o que mais parece com a dela.
import Link from "next/link";
import Icon from "@/components/Icon";

export const EXEMPLOS = [
  { slug: "cantina-da-nonna", tipo: "Restaurante e pizzaria", nome: "Cantina da Nonna", capa: "/demo/mini/capa.webp", pos: "50% 45%", texto: "Interface Da marca: massas, pizzas e pratos brasileiros na cor da casa." },
  { slug: "faisca-burger", tipo: "Hamburgueria", nome: "Faísca Burger", capa: "/demo/mini/capa-burger.webp", pos: "50% 60%", texto: "Interface Vitrine: fotos grandes em fundo escuro, ponto da carne e adicionais." },
  { slug: "quintal-cafe", tipo: "Cafeteria", nome: "Quintal Café", capa: "/demo/mini/capa-cafe.webp", pos: "50% 70%", texto: "Interface Revista: letra elegante, cafés e doces da tarde." },
];

export default function Exemplos() {
  return (
    <section id="exemplos" className="relative scroll-mt-16 py-24 md:py-32">
      <div className="relative mx-auto max-w-[1200px] px-5 md:px-8">
        <h2 className="cine-title max-w-4xl text-[clamp(40px,6vw,88px)] leading-[0.95]">Abra o exemplo do seu tipo de casa.</h2>
        <p className="mt-6 max-w-2xl text-[18px] leading-relaxed text-white/60">São cardápios de verdade, funcionando. Coloque a sua logo e o cardápio pega as cores dela. Depois é só escolher uma das seis interfaces.</p>
        <ul className="mt-12 divide-y divide-white/12 border-y border-white/12">
          {EXEMPLOS.map((e) => (
            <li key={e.slug}>
              <Link href={`/r/${e.slug}?mesa=7`} className="group grid items-center gap-5 py-6 md:grid-cols-[1.35fr_1fr] md:gap-10 md:py-8">
                <span className="block overflow-hidden rounded-[22px]">
                  <img src={e.capa} alt="" loading="lazy" decoding="async" width={1000} height={430} className="aspect-[2.2/1] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" style={{ objectPosition: e.pos }} />
                </span>
                <span className="block">
                  <span className="cine-title block text-[clamp(28px,3.4vw,46px)] leading-[1.02]">{e.tipo}</span>
                  <span className="mt-3 block text-[16.5px] leading-relaxed text-white/65">{e.texto}</span>
                  <span className="mt-5 inline-flex min-h-11 items-center gap-2 text-[16.5px] font-semibold text-[#ff8f68] group-hover:text-white">Abrir {e.nome} <Icon name="external" size={16} /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
