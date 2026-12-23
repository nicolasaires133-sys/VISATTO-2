"use client";
// Assinatura: situação da conta, escolha do plano e pagamento por Pix.
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { api } from "@/lib/client";
import { brl } from "@/lib/format";
import { PLANS, type PlanId, type PlanState } from "@/lib/plans";
import Icon from "@/components/Icon";
import { usePainel } from "../ctx";
import { Dialog, Notice, PageHead } from "../ui";

type Pay = { id: string; plan: string; amount_cents: number; code: string; status: string; created_at: string; paid_at: string | null };
type Data = { state: PlanState; locked: boolean; canPay: boolean; contact: { whatsapp: string; email: string }; payments: Pay[] };
type Bill = { id: string; code: string; amount: number; pix: string; receiver: string; plan: PlanId };
const date = (d: string) => new Date(d).toLocaleDateString("pt-BR");
const planName = (p: string) => (p === "trial" ? "Teste grátis" : PLANS[p as PlanId]?.name ?? "Cortesia");

export default function Assinatura() {
  const { restaurant: r, reload, toast } = usePainel();
  const [d, setD] = useState<Data | null>(null);
  const [bill, setBill] = useState<Bill | null>(null);
  const [qr, setQr] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const load = useCallback(() => api<Data>("/api/painel/assinatura").then(setD).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  if (!d) return err ? <Notice tone="error">{err}</Notice> : <div className="skeleton h-64 rounded-2xl" aria-busy="true" />;

  const s = d.state;
  const waiting = d.payments.find((p) => p.status === "informado");
  const wa = d.contact.whatsapp;
  const talk = (text: string) => `https://wa.me/${wa}?text=${encodeURIComponent(`Olá! Sou do ${r.name}. ${text}`)}`;
  const line =
    s.status === "cortesia" ? "Sua conta está liberada, sem vencimento."
    : s.status === "teste" ? `Teste grátis até ${date(s.until!)}. ${s.days === 1 ? "Falta 1 dia." : `Faltam ${s.days} dias.`}`
    : s.status === "ativo" || s.status === "vencendo" ? `Plano ${planName(s.plan)}, pago até ${date(s.until!)}.`
    : s.status === "tolerancia" ? `${s.plan === "trial" ? "O teste acabou" : "O plano venceu"} em ${date(s.until!)}. Tudo continua funcionando por mais alguns dias.`
    : d.locked ? `${s.plan === "trial" ? "O teste acabou" : "O plano venceu"} em ${date(s.until!)}. Os pedidos pelo celular estão pausados. O cardápio continua no ar e nada foi apagado.`
    : `${s.plan === "trial" ? "O teste acabou" : "O plano venceu"} em ${date(s.until!)}. Escolha um plano para continuar.`;

  async function choose(plan: PlanId) {
    setErr("");
    setBusy(plan);
    try {
      const b = await api("/api/painel/assinatura", { body: { plan } });
      setQr(await QRCode.toDataURL(b.pix, { margin: 1, width: 440 }));
      setBill({ ...b, plan });
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy("");
  }
  async function paid() {
    if (!bill) return;
    setBusy("pago");
    try {
      await api("/api/painel/assinatura", { method: "PUT", body: { id: bill.id } });
      setBill(null);
      toast("Recebemos seu aviso");
      await load();
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy("");
  }

  return (
    <div className="max-w-4xl">
      <PageHead title="Assinatura" sub={line} />
      {err && <div className="mt-5" role="alert"><Notice tone="error">{err}</Notice></div>}
      {waiting && (
        <div className="mt-5"><Notice tone="warn">Estamos conferindo o seu Pix de {brl(waiting.amount_cents)} (código {waiting.code}). Assim que confirmarmos, o plano {planName(waiting.plan)} é liberado aqui. Enquanto isso, continue usando normalmente.</Notice></div>
      )}
      {s.status !== "cortesia" && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {(Object.keys(PLANS) as PlanId[]).map((id) => {
            const p = PLANS[id];
            const mine = s.plan === id;
            return (
              <section key={id} className={`card flex flex-col p-6 ${mine ? "ring-2 ring-ink" : ""}`} aria-label={`Plano ${p.name}`}>
                <h2 className="flex items-center gap-2 text-[19px] font-extrabold">{p.name}{mine && <span className="rounded-full bg-ink px-2.5 py-0.5 text-[12.5px] font-bold text-white">Seu plano</span>}</h2>
                <p className="mt-0.5 text-[14px] text-black/60">{p.sub}</p>
                <p className="tnum mt-4 text-[32px] font-extrabold leading-none">{brl(p.cents)}<span className="text-[15px] font-semibold text-black/60"> por mês</span></p>
                <ul className="mt-5 flex-1 space-y-2.5 text-[14.5px]">
                  {p.features.map((x) => <li key={x} className="flex gap-2.5"><Icon name="check" size={17} stroke={2.4} className="mt-0.5 shrink-0 text-leaf" />{x}</li>)}
                </ul>
                {d.canPay ? (
                  <button onClick={() => choose(id)} disabled={!!busy || !!waiting} className={`${id === "profissional" ? "btn-primary" : "btn-dark"} mt-6 h-12 w-full disabled:opacity-50`}>
                    {busy === id ? "Gerando o Pix..." : mine ? "Pagar mais 1 mês" : `Assinar o ${p.name}`}
                  </button>
                ) : wa ? (
                  <a href={talk(`Quero assinar o plano ${p.name}.`)} target="_blank" rel="noopener" className="btn-dark mt-6 h-12 w-full">Assinar pelo WhatsApp</a>
                ) : (
                  <p className="mt-6 rounded-xl bg-cream px-4 py-3 text-[14px] text-black/70">A assinatura pelo painel abre em breve. Sua conta continua funcionando até lá.</p>
                )}
              </section>
            );
          })}
        </div>
      )}
      <p className="mt-5 text-[14px] text-black/60">Sem fidelidade e sem comissão por pedido. O pagamento é mês a mês por Pix: nada é cobrado sozinho, e para cancelar basta não renovar. O mês novo começa quando o atual termina, então pagar antes não perde dias.</p>

      {d.payments.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 text-[17px] font-bold">Pagamentos</h2>
          <ul className="card divide-y divide-line">
            {d.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[14.5px]">
                <span><b>{planName(p.plan)}</b> <span className="text-black/60">em {date(p.paid_at || p.created_at)}, código {p.code}</span></span>
                <span className="tnum">{brl(p.amount_cents)} <b className={p.status === "pago" ? "text-emerald-800" : p.status === "informado" ? "text-amber-800" : "text-red-700"}>{p.status === "pago" ? "Confirmado" : p.status === "informado" ? "Em conferência" : "Não encontramos o Pix"}</b></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {bill && (
        <Dialog label="Pagar com Pix" onClose={() => setBill(null)}>
          <div className="overflow-y-auto p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <h3 className="text-[21px] font-extrabold">Pagar {brl(bill.amount)} com Pix</h3>
            <p className="mt-1 text-[14.5px] text-black/65">1 mês do plano {planName(bill.plan)}{bill.receiver ? `, para ${bill.receiver}` : ""}. Confira o nome no app do banco antes de pagar.</p>
            <img src={qr} alt="QR code do Pix" className="mx-auto mt-4 w-52 rounded-xl ring-1 ring-black/10" />
            <button onClick={() => navigator.clipboard.writeText(bill.pix).then(() => toast("Código copiado"))} className="btn-ghost mt-4 h-12 w-full"><Icon name="copy" size={17} /> Copiar código Pix</button>
            <button onClick={paid} disabled={busy === "pago"} className="btn-primary mt-2.5 h-12 w-full">{busy === "pago" ? "Avisando..." : "Já paguei"}</button>
            <p className="mt-3 text-center text-[13px] text-black/60">Código do pagamento: {bill.code}</p>
          </div>
        </Dialog>
      )}
    </div>
  );
}
