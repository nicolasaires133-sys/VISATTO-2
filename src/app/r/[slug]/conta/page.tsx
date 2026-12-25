"use client";
// Conta da mesa pelo celular: confere tudo o que a mesa pediu, divide (igual ou "só o que eu comi"),
// escolhe se paga a taxa de serviço e paga com Pix já com o valor, ou chama a equipe com a maquininha.
// Nenhuma taxa é cobrada do cliente, e nada vem marcado sem ele escolher.
import { use, useEffect, useMemo, useState } from "react";
import { readable } from "@/lib/color";
import Link from "next/link";
import QRCode from "qrcode";
import { api } from "@/lib/client";
import Icon from "@/components/Icon";
import { brl } from "@/lib/format";
import Rate from "../Rate";
import Topo, { casaProps, type Casa } from "../Topo";
import { useFrases } from "../frases";
import { useBigText, useMenuTheme } from "../parts";

type Line = { id: string; order_id: string; name: string; qty: number; price_cents: number; notes: string };
type Bill = {
  table: string;
  orders: { id: string; number: number; status: string; created_at: string }[];
  items: Line[];
  subtotal_cents: number;
  service_pct: number;
  pix: boolean;
  demo?: boolean;
  pending: { amount_cents: number; method: string; created_at: string } | null;
  restaurant: Casa & { google_review_url: string; menu_theme?: string };
};
type Mode = "tudo" | "dividir" | "itens";

export default function Conta({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ mesa?: string }> }) {
  const { slug } = use(params);
  const { mesa = "" } = use(searchParams);
  const [table, setTable] = useState(mesa);
  useBigText();
  const [typed, setTyped] = useState(mesa);
  const [bill, setBill] = useState<Bill | null>(null);
  const [L] = useFrases();
  useMenuTheme(bill?.restaurant.menu_theme);
  const [err, setErr] = useState("");
  const [mode, setMode] = useState<Mode>("tudo");
  const [people, setPeople] = useState(2);
  const [mine, setMine] = useState<Set<string>>(new Set());
  const [service, setService] = useState(true);
  const [pix, setPix] = useState<{ code: string; img: string; amount: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState("");
  const [sent, setSent] = useState<{ method: string; amount: number; order: string } | null>(null);

  async function load(t = table) {
    if (!t.trim()) return;
    setErr("");
    try {
      setBill(await api<Bill>(`/api/r/${slug}/conta?mesa=${encodeURIComponent(t.trim())}`));
    } catch (e: any) {
      setErr(e.message);
    }
  }
  useEffect(() => {
    load(); // eslint-disable-line react-hooks/exhaustive-deps
  }, [table]);

  const color = readable(bill?.restaurant.primary_color);
  const pct = bill?.service_pct ?? 0;
  const base = useMemo(() => {
    if (!bill) return 0;
    if (mode === "dividir") return Math.ceil(bill.subtotal_cents / people);
    if (mode === "itens") return bill.items.filter((l) => mine.has(l.id)).reduce((s, l) => s + l.price_cents * l.qty, 0);
    return bill.subtotal_cents;
  }, [bill, mode, people, mine]);
  const serviceCents = service && pct > 0 ? Math.round((base * pct) / 100) : 0;
  const total = base + serviceCents;
  const part = mode !== "tudo";

  // a conta mudou de valor: o Pix gerado antes não vale mais
  useEffect(() => setPix(null), [total]);

  async function pay(method: "pix" | "pix-feito" | "cartao" | "dinheiro") {
    if (!bill || !total) return;
    setBusy(method);
    setErr("");
    try {
      if (method === "pix") {
        const res = await api<{ code: string; amount_cents: number }>(`/api/r/${slug}/conta`, { body: { table: bill.table, amount: total, method } });
        const img = await QRCode.toDataURL(res.code, { margin: 1, width: 520, errorCorrectionLevel: "M" });
        setPix({ code: res.code, img, amount: res.amount_cents });
      } else {
        const res = await api<{ last_order: string }>(`/api/r/${slug}/conta`, {
          body: { table: bill.table, amount: total, method, people: mode === "dividir" ? people : 1, part },
        });
        setSent({ method, amount: total, order: res.last_order });
        setPix(null);
      }
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy("");
  }
  async function copy() {
    if (!pix) return;
    try {
      await navigator.clipboard.writeText(pix.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  }

  if (!table)
    return (
      <main className="mx-auto min-h-dvh max-w-md bg-white px-5 pt-10">
        <h1 className="fs-28 font-extrabold">{L("Conta da mesa")}</h1>
        <form onSubmit={(e) => { e.preventDefault(); setTable(typed.trim()); }} className="mt-5">
          <label className="label" htmlFor="mesa">{L("Número da sua mesa")}</label>
          <div className="flex gap-2">
            <input id="mesa" className="input h-12 max-w-32 text-lg font-bold" inputMode="numeric" maxLength={20} value={typed} onChange={(e) => setTyped(e.target.value)} />
            <button className="btn-dark h-12 px-5">{L("Ver a conta")}</button>
          </div>
        </form>
      </main>
    );

  if (!bill)
    return (
      <main className="mx-auto min-h-dvh max-w-md bg-white px-5 py-10" aria-busy={!err}>
        {err ? (
          <>
            <h1 className="text-2xl font-extrabold">{err}</h1>
            <button onClick={() => load()} className="btn-ghost mt-5">{L("Tentar de novo")}</button>
          </>
        ) : (
          <>
            <div className="skeleton h-8 w-48 rounded-lg" />
            <div className="skeleton mt-4 h-28 rounded-2xl" />
            <div className="skeleton mt-4 h-48 rounded-2xl" />
          </>
        )}
      </main>
    );

  const back = `/r/${slug}?mesa=${encodeURIComponent(bill.table)}`;
  const empty = bill.orders.length === 0;
  const cooking = bill.orders.some((o) => ["novo", "preparo", "pronto"].includes(o.status));

  return (
    <main {...casaProps(bill.restaurant)} className="mx-auto min-h-dvh max-w-md bg-white pb-12 md:max-w-xl">
      <Topo r={bill.restaurant} back={back} backLabel={L("Voltar ao cardápio")} sub={L("Mesa {n}", { n: bill.table })} right={<button onClick={() => load()} aria-label={L("Atualizar a conta")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full" style={{ background: "rgb(0 0 0 / .22)" }}><Icon name="refresh" size={18} /></button>}>
        <div className="mt-5 flex items-end justify-between gap-3">
          <h1 className="fs-31 font-extrabold leading-[1.04]">{L("Conta da mesa")}</h1>
          {!empty && <span className="tnum pb-0.5 font-display fs-22 font-bold">{brl(bill.subtotal_cents)}</span>}
        </div>
      </Topo>
      <div className="px-5">

      {empty ? (
        <section className="mt-6 rounded-2xl bg-[#efefeb] p-5">
          <p className="fs-16 font-bold">{L("Nenhum pedido aberto nesta mesa.")}</p>
          <p className="mt-1 fs-14.5 text-black/60">{L("Se você pediu com o garçom, a conta está com a equipe. Confira também se o número da mesa está certo.")}</p>
          <Link href={back} className="btn-dark mt-4 h-11 px-4">{L("Ver o cardápio")}</Link>
        </section>
      ) : (
        <>
          {bill.pending && !sent && (
            <p role="status" className="mt-4 flex gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 fs-14 text-emerald-950 ring-1 ring-emerald-200">
              <Icon name="check" size={18} className="mt-0.5 shrink-0" />
              {L("A equipe já foi avisada de um pagamento de {v}. Se outra pessoa da mesa vai pagar a parte dela, pode seguir.", { v: brl(bill.pending.amount_cents) })}
            </p>
          )}
          {cooking && (
            <p className="mt-4 flex gap-2 rounded-xl bg-amber-50 px-3 py-2.5 fs-14 text-amber-950">
              <Icon name="clock" size={18} className="mt-0.5 shrink-0" />
              {L("Ainda tem pedido saindo da cozinha. Se pedirem mais alguma coisa, ela entra nesta conta.")}
            </p>
          )}

          <section className="mt-5" aria-label={L("O que a mesa pediu")}>
            <ul className="divide-y divide-line fs-15">
              {bill.items.map((l) => {
                const on = mine.has(l.id);
                const row = (
                  <>
                    <span className="min-w-0">
                      <b className="tnum">{l.qty}x</b> {l.name}
                      {l.notes ? <span className="block fs-13 text-black/60">{l.notes}</span> : null}
                    </span>
                    <span className="tnum shrink-0">{brl(l.price_cents * l.qty)}</span>
                  </>
                );
                return mode === "itens" ? (
                  <li key={l.id}>
                    <label className="flex cursor-pointer items-center gap-3 py-2.5">
                      <input
                        type="checkbox"
                        className="h-5 w-5 shrink-0"
                        style={{ accentColor: color }}
                        checked={on}
                        onChange={() => setMine((m) => { const n = new Set(m); if (n.has(l.id)) n.delete(l.id); else n.add(l.id); return n; })}
                      />
                      <span className="flex min-w-0 flex-1 justify-between gap-3">{row}</span>
                    </label>
                  </li>
                ) : (
                  <li key={l.id} className="flex justify-between gap-3 py-2.5">{row}</li>
                );
              })}
            </ul>
            <div className="flex justify-between border-t border-line pt-3 fs-15 font-semibold">
              <span>{L("Total da mesa")}</span>
              <span className="tnum">{brl(bill.subtotal_cents)}</span>
            </div>
          </section>

          <section className="mt-6" aria-label="Como dividir">
            <h2 className="fs-16 font-bold">{L("Quem vai pagar?")}</h2>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-[#efefeb] p-1 fs-14 font-semibold" role="tablist">
              {([["tudo", "A conta toda"], ["dividir", "Dividir igual"], ["itens", "Só o que pedi"]] as const).map(([k, label]) => (
                <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={`rounded-lg px-1 py-2.5 transition-colors ${mode === k ? "bg-white shadow-sm" : "text-black/55"}`}>
                  {L(label)}
                </button>
              ))}
            </div>
            {mode === "dividir" && (
              <div className="mt-3 flex items-center justify-between rounded-xl px-1">
                <span className="fs-15">{L("Dividir entre")}</span>
                <span className="flex items-center gap-2">
                  <button aria-label={L("Menos uma pessoa")} onClick={() => setPeople((p) => Math.max(2, p - 1))} className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-black/15"><Icon name="minus" size={16} /></button>
                  <b className="tnum w-20 text-center fs-16">{L("{n} pessoas", { n: people })}</b>
                  <button aria-label={L("Mais uma pessoa")} onClick={() => setPeople((p) => Math.min(30, p + 1))} className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-black/15"><Icon name="plus" size={16} /></button>
                </span>
              </div>
            )}
            {mode === "itens" && mine.size === 0 && <p className="mt-2 fs-13.5 text-black/55">{L("Marque na lista acima o que é seu.")}</p>}
          </section>

          <section className="mt-5 space-y-2 rounded-2xl bg-[#efefeb] p-4 fs-15" aria-label="Resumo">
            <div className="flex justify-between"><span>{L(mode === "tudo" ? "Consumo" : "Sua parte")}</span><span className="tnum">{brl(base)}</span></div>
            {pct > 0 && (
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="flex items-center gap-2.5">
                  <input type="checkbox" className="h-5 w-5" style={{ accentColor: color }} checked={service} onChange={(e) => setService(e.target.checked)} />
                  <span>{L("Taxa de serviço {p}%", { p: pct })} <span className="text-black/60">{L("(opcional)")}</span></span>
                </span>
                <span className="tnum">{brl(serviceCents)}</span>
              </label>
            )}
            <div className="flex justify-between border-t border-black/10 pt-2 font-display fs-21 font-bold">
              <span>{L("Você paga")}</span>
              <span className="tnum" aria-live="polite">{brl(total)}</span>
            </div>
          </section>

          {sent ? (
            <section className="animate-enter mt-6 rounded-2xl p-4 text-white" style={{ background: "#172033" }} role="status">
              <p className="flex items-center gap-2 fs-17 font-bold"><Icon name="check" size={20} stroke={2.6} /> {L("Equipe avisada")}</p>
              <p className="mt-1 fs-14.5 text-white/75">
                {sent.method === "pix-feito"
                  ? L("Avisamos que você pagou {v} no Pix. A equipe confere e fecha a mesa.", { v: brl(sent.amount) })
                  : sent.method === "cartao"
                    ? L("Já vão levar a maquininha para você pagar {v}.", { v: brl(sent.amount) })
                    : L("Já vão até a mesa receber {v} em dinheiro.", { v: brl(sent.amount) })}
              </p>
            </section>
          ) : pix ? (
            <section className="animate-enter mt-6 rounded-2xl p-4 ring-1 ring-black/10" aria-label="Pagar com Pix">
              <h2 className="fs-17 font-bold">{L("Pix de {v}", { v: brl(pix.amount) })}</h2>
              <p className="mt-1 fs-14 text-black/60">{L("Copie o código e cole no app do seu banco, em Pix copia e cola. O valor de {v} já vem preenchido.", { v: brl(pix.amount) })}</p>
              {bill.demo && <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 fs-13.5 text-amber-950">Cardápio de exemplo: este código é só demonstração e o banco vai recusar. No seu restaurante, ele usa a sua chave Pix.</p>}
              <button onClick={copy} className="btn mt-3 h-12 w-full fs-15.5 text-white" style={{ background: color }}>
                <Icon name={copied ? "check" : "copy"} size={18} /> {L(copied ? "Código copiado" : "Copiar código Pix")}
              </button>
              <details className="mt-3">
                <summary className="cursor-pointer fs-14 font-semibold text-black/60">{L("Pagar lendo o QR em outro celular")}</summary>
                <img src={pix.img} alt="QR do Pix com o valor da conta" className="mx-auto mt-3 w-56 rounded-xl ring-1 ring-black/10" />
              </details>
              <button onClick={() => pay("pix-feito")} disabled={!!busy} className="btn-dark mt-4 h-12 w-full">
                {L(busy === "pix-feito" ? "Avisando..." : "Já paguei, avisar a equipe")}
              </button>
              <button onClick={() => setPix(null)} className="mt-2 h-10 w-full fs-14 font-semibold text-black/55">{L("Pagar de outro jeito")}</button>
            </section>
          ) : (
            <section className="mt-6 space-y-2.5" aria-label="Como pagar">
              <h2 className="fs-16 font-bold">{L("Como você quer pagar?")}</h2>
              {bill.pix && (
                <button onClick={() => pay("pix")} disabled={!!busy || !total} className="btn h-[52px] w-full justify-between px-5 fs-16 text-white disabled:opacity-40" style={{ background: color }}>
                  <span className="flex items-center gap-2"><Icon name="pix" size={19} /> {L(busy === "pix" ? "Gerando o Pix..." : "Pagar com Pix agora")}</span>
                  <span className="tnum">{brl(total)}</span>
                </button>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <button onClick={() => pay("cartao")} disabled={!!busy || !total} className="btn-ghost h-12 disabled:opacity-40">
                  <Icon name="card" size={18} /> {L(busy === "cartao" ? "Avisando..." : "Cartão")}
                </button>
                <button onClick={() => pay("dinheiro")} disabled={!!busy || !total} className="btn-ghost h-12 disabled:opacity-40">
                  <Icon name="cash" size={18} /> {L(busy === "dinheiro" ? "Avisando..." : "Dinheiro")}
                </button>
              </div>
              <p className="fs-13 text-black/60">{L("Cartão ou dinheiro: a equipe vem até a mesa. Sem nenhuma taxa a mais pelo app.")}</p>
            </section>
          )}
          {err && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2.5 fs-14 text-red-800">{err}</p>}

          {sent && <Rate slug={slug} id={sent.order} color={color} name={bill.restaurant.name} title="Como foi a sua visita?" />}

          <Link href={back} className="btn-ghost mt-6 h-12 w-full">{L("Voltar ao cardápio")}</Link>
        </>
      )}
      </div>
    </main>
  );
}
