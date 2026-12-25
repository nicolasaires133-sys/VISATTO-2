"use client";
// A pessoa monta uma pizza meio a meio ali mesmo e gira. É o mesmo motor do cardápio.
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { demoFile, type DemoModel } from "@/lib/demoModels";

const DishViewer = dynamic(() => import("@/components/DishViewer"), { ssr: false });
const SABORES: [DemoModel, string][] = [["pizza", "Calabresa"], ["pizza-margherita", "Margherita"], ["pizza-portuguesa", "Portuguesa"], ["pizza-frango-catupiry", "Frango com Catupiry"], ["pizza-pepperoni", "Pepperoni"], ["pizza-quatro-queijos", "Quatro queijos"], ["pizza-brigadeiro", "Brigadeiro"]];

export default function MeioAMeio() {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [a, setA] = useState<DemoModel>("pizza");
  const [b, setB] = useState<DemoModel>("pizza-margherita");
  const [glb, setGlb] = useState("");
  const [err, setErr] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return;
    let alive = true;
    setErr(false);
    import("@/lib/juntar").then((j) => j.meioAMeio(demoFile(a, "glb"), demoFile(b, "glb"))).then((r) => { if (alive) setGlb((v) => { if (v) setTimeout(() => URL.revokeObjectURL(v), 2000); return r.glb; }); else URL.revokeObjectURL(r.glb); }).catch(() => alive && setErr(true));
    return () => { alive = false; };
  }, [near, a, b]);
  const pick = (label: string, v: DemoModel, set: (x: DemoModel) => void, other: DemoModel) => (
    <fieldset>
      <legend className="text-[16px] font-bold">{label}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {SABORES.map(([f, n]) => <button key={f} type="button" aria-pressed={v === f} disabled={other === f} onClick={() => set(f)} className={`min-h-11 rounded-full px-4 text-[15px] font-semibold transition-colors ${v === f ? "bg-white text-[#141b2d]" : "bg-white/10 text-white hover:bg-white/20 disabled:opacity-45"}`}>{n}</button>)}
      </div>
    </fieldset>
  );
  return (
    <section id="meio-a-meio" className="relative scroll-mt-16 py-24 md:py-32">
      <div className="relative mx-auto grid max-w-[1200px] items-center gap-10 px-5 md:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <h2 className="cine-title text-[clamp(40px,5.4vw,76px)] leading-[0.95]">Meio a meio também em 3D.</h2>
          <p className="mt-5 max-w-lg text-[18px] leading-relaxed text-white/65">O cliente escolhe os dois sabores, vê a pizza montada e leva para a mesa dele pela câmera. Monte uma agora.</p>
          <div className="mt-8 space-y-6">{pick("Uma metade", a, setA, b)}{pick("Outra metade", b, setB, a)}</div>
        </div>
        <div ref={box} className="min-h-[340px] md:min-h-[460px]">
          {glb ? <DishViewer key={glb} model={{ glb }} alt="Pizza meio a meio em 3D" height="clamp(340px, 46vw, 460px)" hideDims hot orbit="0deg 48deg 92%" surface="madeira" showArButton={false} /> : <div role="status" className="grid h-[clamp(340px,46vw,460px)] place-items-center rounded-2xl bg-white/[0.06] text-[16px] text-white/70">{err ? "Não deu para montar a pizza neste aparelho." : "Montando a pizza..."}</div>}
        </div>
      </div>
    </section>
  );
}
