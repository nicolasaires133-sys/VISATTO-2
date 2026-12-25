"use client";
// Proposta comercial em uma folha A4, para mandar em PDF ou levar impressa na visita. Só a administração usa.
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import Logo from "@/components/Logo";
import { api } from "@/lib/client";
import { toCents } from "@/lib/dinheiro";
import { brl } from "@/lib/format";
import { PLANS, type PlanId } from "@/lib/plans";
import { EXEMPLOS } from "@/app/home/Exemplos";
import { lerCasa, linkPrevia } from "@/lib/previa";
import { usePainel } from "../../ctx";
import { Notice, PageHead } from "../../ui";

const money = (c: number) => brl(c).replace(/,00$/, "");
export default function Proposta() {
  const { team } = usePainel();
  const [f, setF] = useState({ casa: "", contato: "", plano: "profissional" as PlanId, exemplo: "cantina-da-nonna", pratos: "10", valor: "", desconto: "", dias: "10", obs: "" });
  const [emp, setEmp] = useState({ whatsapp: "", email: "" });
  const [qr, setQr] = useState("");
  const [host, setHost] = useState("");
  const [now] = useState(() => Date.now());
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  useEffect(() => {
    setHost(window.location.host);
    api("/api/contato").then(setEmp).catch(() => {});
    try { setF((x) => ({ ...x, ...JSON.parse(localStorage.getItem("visatto:proposta") || "{}"), casa: "", contato: "", obs: "" })); } catch {}
  }, []);
  // o QR abre o exemplo do mesmo tipo de casa
  useEffect(() => { QRCode.toString(window.location.origin + (lerCasa(f.casa) ? linkPrevia(f.exemplo, { casa: lerCasa(f.casa), cor: "" }) : `/r/${f.exemplo}`), { type: "svg", margin: 0, width: 160 }).then(setQr); }, [f.exemplo, f.casa]);
  useEffect(() => { try { localStorage.setItem("visatto:proposta", JSON.stringify({ plano: f.plano, pratos: f.pratos, valor: f.valor, dias: f.dias })); } catch {} }, [f.plano, f.pratos, f.valor, f.dias]);
  if (!team) return <Notice tone="warn">Esta tela é da administração da Visatto.</Notice>;
  const p = PLANS[f.plano], n = Number(f.pratos) || 0, each = toCents(f.valor), off = Math.min(toCents(f.desconto), n * each), total = Math.max(0, n * each - off);
  const until = new Date(now + (Number(f.dias) || 10) * 86_400_000).toLocaleDateString("pt-BR");
  const field = (id: keyof typeof f, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><label className="label" htmlFor={`p-${id}`}>{label}</label><input id={`p-${id}`} className="input" maxLength={80} value={f[id]} onChange={(e) => set({ [id]: e.target.value })} {...extra} /></div>
  );
  return (
    <div>
      <PageHead title="Proposta" sub="Preencha e salve em PDF para mandar no WhatsApp ou levar impressa na visita.">
        <Link href="/painel/equipe" className="btn-ghost h-11">Voltar</Link>
        <button onClick={() => window.print()} disabled={!f.casa.trim()} className="btn-primary h-11"><Icon name="printer" size={17} /> Imprimir ou salvar em PDF</button>
      </PageHead>
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)] print:mt-0 print:block">
        <div className="no-print card space-y-4 p-5">
          {field("casa", "Restaurante", { placeholder: "Ex.: Cantina da Vila", autoFocus: true })}
          {field("contato", "Aos cuidados de", { placeholder: "Nome de quem decide" })}
          <div><label className="label" htmlFor="p-ex">Tipo de casa (exemplo do QR)</label><select id="p-ex" className="input" value={f.exemplo} onChange={(e) => set({ exemplo: e.target.value })}>{EXEMPLOS.map((x) => <option key={x.slug} value={x.slug}>{x.tipo}</option>)}</select></div>
          <div><label className="label" htmlFor="p-plano">Plano</label><select id="p-plano" className="input" value={f.plano} onChange={(e) => set({ plano: e.target.value as PlanId })}>{(Object.keys(PLANS) as PlanId[]).map((k) => <option key={k} value={k}>{PLANS[k].name}, {money(PLANS[k].cents)} por mês</option>)}</select></div>
          <div className="grid grid-cols-2 gap-3">{field("pratos", "Pratos em 3D", { inputMode: "numeric" })}{field("valor", "Valor por prato", { inputMode: "decimal", placeholder: "R$" })}</div>
          <div className="grid grid-cols-2 gap-3">{field("desconto", "Desconto no 3D", { inputMode: "decimal", placeholder: "R$" })}{field("dias", "Vale por (dias)", { inputMode: "numeric" })}</div>
          <div><label className="label" htmlFor="p-obs">Observação</label><textarea id="p-obs" className="input min-h-20" maxLength={400} value={f.obs} onChange={(e) => set({ obs: e.target.value })} placeholder="Ex.: entrega do 3D em até 15 dias" /></div>
          {!each && n > 0 && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[13.5px] text-amber-950">Sem o valor por prato, a proposta sai com o 3D “a combinar”.</p>}
        </div>

        <article className="paper bg-white p-[clamp(20px,5vw,52px)] text-[11pt] leading-[1.5] text-[#141b2d] shadow-sm ring-1 ring-black/10 print:p-0 print:shadow-none print:ring-0">
          <header className="flex items-center justify-between gap-6">
            <Logo size={34} className="text-[#141b2d]" />
            <p className="text-right text-[10pt] text-black/60">{new Date(now).toLocaleDateString("pt-BR")}<br />Vale até {until}</p>
          </header>
          <h2 className="mt-9 font-display text-[25pt] font-extrabold leading-[1.08]">O cliente vê o prato na mesa antes de pedir.</h2>
          <p className="mt-3 text-[12pt]">Proposta para <b>{f.casa.trim() || "(nome do restaurante)"}</b>{f.contato.trim() ? `, aos cuidados de ${f.contato.trim()}` : ""}.</p>
          <div className="mt-6 flex items-start gap-6 rounded-2xl bg-[#f6f1e8] p-5 [print-color-adjust:exact]">
            <div className="min-w-0 flex-1">
              <p className="font-display text-[14pt] font-bold">Veja agora, no seu celular</p>
              <p className="mt-1">Aponte a câmera para o QR, abra um prato e toque em Ver na minha mesa. É uma prévia com o nome do seu restaurante e pratos de exemplo.</p>
            </div>
            {qr && <div className="w-[27mm] shrink-0 rounded-lg bg-white p-1.5 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />}
          </div>
          <div className="mt-7 grid gap-7 sm:grid-cols-2 print:grid-cols-2">
            <section>
              <h3 className="font-display text-[13pt] font-bold">Plano {p.name}</h3>
              <p className="mt-1 text-[17pt] font-extrabold">{money(p.cents)} <span className="text-[10.5pt] font-normal text-black/60">por mês</span></p>
              <ul className="mt-2 space-y-1">{p.features.map((x) => <li key={x} className="flex gap-2"><Icon name="check" size={16} stroke={2.6} className="mt-1 shrink-0 text-[#cf4520]" />{x}</li>)}</ul>
            </section>
            <section>
              <h3 className="font-display text-[13pt] font-bold">Cardápio 3D</h3>
              <p className="mt-1 text-[17pt] font-extrabold">{each && n ? money(total) : "A combinar"} {each > 0 && n > 0 && <span className="text-[10.5pt] font-normal text-black/60">uma vez</span>}</p>
              <ul className="mt-2 space-y-1">
                {[n ? `${n} ${n === 1 ? "prato modelado" : "pratos modelados"} pela nossa equipe${each ? ` (${money(each)} cada)` : ""}` : "Pratos modelados pela nossa equipe", ...(off ? [`Desconto de ${money(off)} já incluído`] : []), "Tamanho e cores de verdade", "Ver na mesa no iPhone e no Android, sem aplicativo"].map((x) => <li key={x} className="flex gap-2"><Icon name="check" size={16} stroke={2.6} className="mt-1 shrink-0 text-[#cf4520]" />{x}</li>)}
              </ul>
            </section>
          </div>
          <section className="mt-7 border-t border-black/15 pt-5">
            <h3 className="font-display text-[13pt] font-bold">Como começa</h3>
            <p className="mt-1">São 7 dias grátis para testar o cardápio com a sua equipe, sem cartão. Gostou, paga por Pix, mês a mês. Sem fidelidade e sem comissão sobre os pedidos.</p>
            {f.obs.trim() && <p className="mt-2 whitespace-pre-line"><b>Observação:</b> {f.obs.trim()}</p>}
          </section>
          <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-black/15 pt-3 text-[10pt] text-black/65">
            <span>{host}</span>
            <span>{[emp.whatsapp && `WhatsApp ${emp.whatsapp}`, emp.email].filter(Boolean).join(" · ")}</span>
          </footer>
        </article>
      </div>
    </div>
  );
}
