import MontarPrevia from "@/components/MontarPrevia";
export default function Previa() {
  return (
    <section id="previa" className="relative scroll-mt-16 py-24 md:py-32">
      <div className="relative mx-auto max-w-[1200px] px-5 md:px-8">
        <h2 className="cine-title max-w-4xl text-[clamp(40px,6vw,88px)] leading-[0.95]">Veja com o nome do seu restaurante.</h2>
        <p className="mb-12 mt-6 max-w-2xl text-[18px] leading-relaxed text-white/65">Escreva o nome e escolha a cor. O cardápio muda na hora, sem cadastro. Os pratos são de exemplo; os seus entram depois.</p>
        <MontarPrevia dark />
      </div>
    </section>
  );
}
