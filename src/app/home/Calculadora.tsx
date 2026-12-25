"use client";
// Conta rápida: quanto entra a mais por mês e em quantos dias o plano se paga. É simulação, com os números da pessoa.
import { useState } from "react";
import { brl } from "@/lib/format";
import { PLANS } from "@/lib/plans";

const num = (n: number) => n.toLocaleString("pt-BR");
export default function Calculadora() {
  const [orders, setOrders] = useState(50);
  const [ticket, setTicket] = useState(60);
  const [lift, setLift] = useState(5);
  const DAYS = 26;
  const extraDay = orders * ticket * (lift / 100) * 100;
  const month = extraDay * DAYS;
  const plan = PLANS.profissional;
  const pay = extraDay > 0 ? Math.ceil(plan.cents / extraDay) : 0;
  const row = (id: string, label: string, v: number, set: (n: number) => void, min: number, max: number, step: number, show: string) => (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-[16.5px] text-white/75">{label}</label>
        <output htmlFor={id} className="tnum text-[24px] font-bold">{show}</output>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(Number(e.target.value))} aria-valuetext={show} className="cine-range mt-3 w-full" style={{ ["--p" as string]: `${((v - min) / (max - min)) * 100}%` }} />
    </div>
  );
  return (
    <section id="conta" className="relative scroll-mt-16 py-20 md:py-28">
      <div className="relative mx-auto max-w-[1200px] px-5 md:px-8">
        <h2 className="cine-title max-w-3xl text-[clamp(38px,5.4vw,76px)] leading-[0.97]">Faça a conta da sua casa.</h2>
        <div className="mt-12 grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="space-y-9">
            {row("k-ped", "Pedidos por dia", orders, setOrders, 10, 300, 5, num(orders))}
            {row("k-tic", "Valor médio de cada pedido", ticket, setTicket, 15, 200, 5, `R$ ${num(ticket)}`)}
            {row("k-mais", "Se cada pedido subir", lift, setLift, 1, 20, 1, `${lift}%`)}
          </div>
          <div aria-live="polite">
            <p className="text-[17px] text-white/65">Entram a mais por mês</p>
            <p className="cine-title mt-2 text-[clamp(52px,8vw,112px)] leading-[0.95]">{brl(Math.round(month)).replace(/,\d\d$/, "")}</p>
            <p className="mt-5 text-[18px] leading-relaxed text-white/75">
              {pay <= DAYS ? <>O plano {plan.name}, de {brl(plan.cents).replace(/,00$/, "")} por mês, se paga em <b className="text-white">{pay} {pay === 1 ? "dia" : "dias"} de casa aberta</b>.</> : <>Com esses números, o plano {plan.name} ainda não se paga no mês. O Essencial custa {brl(PLANS.essencial.cents).replace(/,00$/, "")}.</>}
            </p>
            <p className="mt-6 max-w-md text-[14px] leading-relaxed text-white/60">
              Simulação sobre o faturamento, com {DAYS} dias por mês. Um <a className="underline underline-offset-4 hover:text-white" href="https://gironews.com/food-service/estabelecimentos-com-cardapios-digitais-podem-alcancar-de-10-a-25-no-ticket-medio/" target="_blank" rel="noopener">levantamento da Goomer</a>, empresa do setor, fala em 10% a 25% a mais com cardápio digital. Começamos em 5% para ser cuidadosos.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
