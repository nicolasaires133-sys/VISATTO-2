// O que a pesquisa mostra sobre ver o prato na mesa antes de pedir. Números de estudos independentes, com o link de cada um.
import Icon from "@/components/Icon";

const Bar = ({ n, label, hot }: { n: number; label: string; hot?: boolean }) => (
  <div>
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-[16.5px] text-white/75">{label}</span>
      <span className={`cine-title tnum text-[clamp(44px,6vw,76px)] leading-none ${hot ? "!bg-none !text-[#ff7a4d] [-webkit-text-fill-color:#ff7a4d]" : ""}`}>{n}%</span>
    </div>
    <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
      <div className="h-full rounded-full" style={{ width: `${n * 2}%`, background: hot ? "linear-gradient(90deg,#cf4520,#ff7a4d)" : "rgba(255,255,255,.42)" }} />
    </div>
  </div>
);
const Fonte = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener" className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-[14px] font-semibold text-white/70 underline underline-offset-4 hover:text-white">
    {children} <Icon name="external" size={14} />
  </a>
);

const COLS = ["Papel", "PDF no QR", "Visatto"];
const ROWS: [string, string, string, string][] = [
  ["Ver o prato na mesa, no tamanho real", "", "", "sim"],
  ["Mudar preço ou tirar um prato na hora", "", "", "sim"],
  ["Pedido chega na cozinha com o número da mesa", "", "", "sim"],
  ["Sugere a bebida e a sobremesa que combinam", "", "", "sim"],
  ["Mostra o que mais vende e o que dá lucro", "", "", "sim"],
  ["Dá para ler sem celular", "sim", "", "sim"],
];

export default function Prova() {
  return (
    <section id="resultado" className="relative scroll-mt-16 py-24 md:py-32">
      <div className="relative mx-auto max-w-[1200px] px-5 md:px-8">
        <h2 className="cine-title max-w-4xl text-[clamp(40px,6vw,88px)] leading-[0.95]">Quem vê o prato na mesa pede mais.</h2>
        <div className="mt-14 grid gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
          <div>
            <p className="max-w-xl text-[18px] leading-relaxed text-white/65">Em um restaurante, pesquisadores mostraram o mesmo cardápio de sobremesas de dois jeitos. Estes foram os clientes que pediram sobremesa:</p>
            <div className="mt-9 max-w-xl space-y-8">
              <Bar n={18} label="Viu a foto na tela" />
              <Bar n={41} label="Viu a sobremesa na mesa, pela câmera" hot />
            </div>
            <Fonte href="https://link.springer.com/article/10.1007/s11747-022-00919-x">Estudo com cerca de 100 clientes, publicado pela Springer</Fonte>
          </div>
          <div className="space-y-9 self-end border-t border-white/15 pt-9 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <div>
              <p className="text-[20px] font-bold leading-snug">Dá vontade de conhecer a casa</p>
              <p className="mt-2 text-[16px] leading-relaxed text-white/60">Em 2026, uma universidade americana comparou cardápios. Com realidade aumentada, mais gente quis ir ao restaurante e contar para os outros.</p>
              <Fonte href="https://news.wsu.edu/press-release/2026/02/18/augmented-reality-menus-may-help-restaurants-attract-customers/">Washington State University</Fonte>
            </div>
            <p className="text-[14px] leading-relaxed text-white/60">São estudos independentes, feitos com outros sistemas. O resultado muda de casa para casa.</p>
          </div>
        </div>

        <div className="mt-20 overflow-x-auto">
          <table className="w-full border-collapse text-left text-[14.5px] sm:text-[16px]">
            <caption className="cine-title pb-7 text-left text-[clamp(28px,3.4vw,44px)] leading-tight">O que cada cardápio faz</caption>
            <thead>
              <tr className="border-b border-white/25 text-[15px]">
                <th scope="col" className="w-[46%] py-3 pr-4 font-semibold text-white/60"><span className="sr-only">Recurso</span></th>
                {COLS.map((c, i) => <th key={c} scope="col" className={`px-1.5 py-3 text-center align-bottom font-bold sm:px-3 ${i === 2 ? "text-[#ff7a4d]" : "text-white/70"}`}>{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([t, ...v]) => (
                <tr key={t} className="border-b border-white/10">
                  <th scope="row" className="py-4 pr-4 font-semibold text-white/90">{t}</th>
                  {v.map((x, i) => (
                    <td key={i} className={`px-1.5 py-4 text-center sm:px-3 ${i === 2 ? "bg-white/[0.045]" : ""}`}>
                      {x ? <><Icon name="check" size={20} stroke={2.6} className={`mx-auto ${i === 2 ? "text-[#ff7a4d]" : "text-white/70"}`} /><span className="sr-only">Sim</span></> : <><span aria-hidden className="mx-auto block h-0.5 w-4 rounded bg-white/25" /><span className="sr-only">Não</span></>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
