"use client";
// Acompanhamento do pedido: o cliente vê em que etapa está, sem precisar perguntar ao garçom.
import { use, useEffect, useRef, useState } from "react";
import { readable, readableOnDark } from "@/lib/color";
import Link from "next/link";
import { api } from "@/lib/client";
import Icon from "@/components/Icon";
import { brl, PAYMENT_LABEL } from "@/lib/format";
import Igual from "../../Igual";
import Rate from "../../Rate";
import Stamps from "../../Stamps";
import { save, useBigText, useMenuTheme } from "../../parts";

const STEPS = {
  mesa: [
    { key: "novo", label: "Recebido" },
    { key: "preparo", label: "Em preparo" },
    { key: "pronto", label: "Pronto" },
    { key: "entregue", label: "Na mesa" },
  ],
  delivery: [
    { key: "novo", label: "Recebido" },
    { key: "preparo", label: "Em preparo" },
    { key: "saiu", label: "A caminho" },
    { key: "entregue", label: "Entregue" },
  ],
  retirada: [
    { key: "novo", label: "Recebido" },
    { key: "preparo", label: "Em preparo" },
    { key: "pronto", label: "Pode buscar" },
    { key: "entregue", label: "Retirado" },
  ],
};

type Ch = "mesa" | "delivery" | "retirada";
const PICKUP: Record<string, { t: string; sub: string }> = {
  novo: { t: "Pedido enviado", sub: "O restaurante já recebeu. Assim que aceitarem, você vê aqui." },
  preparo: { t: "Estamos preparando", sub: "Avisamos aqui quando estiver pronto para buscar." },
  pronto: { t: "Pronto! Pode vir buscar", sub: "Seu pedido está esperando no balcão. Diga o número do pedido ao chegar." },
  saiu: { t: "Pronto! Pode vir buscar", sub: "Seu pedido está esperando no balcão." },
  entregue: { t: "Pedido retirado. Bom apetite!", sub: "" },
  cancelado: { t: "O restaurante não pôde aceitar este pedido", sub: "Fale com o restaurante para saber o que houve ou faça um novo pedido." },
};
const HEADLINE: Record<string, { mesa: string; delivery: string; sub: { mesa: string; delivery: string } }> = {
  novo: {
    mesa: "Pedido enviado para a cozinha",
    delivery: "Pedido enviado",
    sub: { mesa: "O restaurante já recebeu. Assim que aceitarem, você vê aqui.", delivery: "O restaurante já recebeu. Assim que aceitarem, você vê aqui." },
  },
  preparo: {
    mesa: "Estamos preparando",
    delivery: "Estamos preparando",
    sub: { mesa: "Seu pedido está na cozinha.", delivery: "Seu pedido está na cozinha. Avisamos quando sair para entrega." },
  },
  pronto: { mesa: "Pronto! Já vai para a sua mesa", delivery: "Pronto", sub: { mesa: "Está saindo da cozinha agora.", delivery: "Está saindo da cozinha agora." } },
  saiu: { mesa: "A caminho", delivery: "Saiu para entrega", sub: { mesa: "", delivery: "O entregador está a caminho do seu endereço." } },
  entregue: { mesa: "Bom apetite!", delivery: "Pedido entregue. Bom apetite!", sub: { mesa: "Seu pedido foi entregue na mesa.", delivery: "" } },
  cancelado: {
    mesa: "O restaurante não pôde aceitar este pedido",
    delivery: "O restaurante não pôde aceitar este pedido",
    sub: { mesa: "Chame um atendente para saber o que houve ou faça um novo pedido.", delivery: "Fale com o restaurante para saber o que houve ou faça um novo pedido." },
  },
};

/** Aviso de "pedido pronto": vibra o celular e toca dois toques curtos (se o navegador deixar). */
function readyAlert() {
  try {
    navigator.vibrate?.([220, 120, 220]);
  } catch {}
  try {
    const A = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new A();
    [0, 0.22].forEach((t, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = i ? 1046 : 784;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.22);
    });
    setTimeout(() => ctx.close().catch(() => {}), 800);
  } catch {}
}

const hhmm = (d: string) => new Date(d).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export default function Pedido({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = use(params);
  const [d, setD] = useState<any>(null);
  useMenuTheme(d?.restaurant?.menu_theme);
  useBigText();
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const lastStatus = useRef("");

  useEffect(() => {
    let stop = false;
    let t: ReturnType<typeof setInterval>;
    const load = () =>
      api(`/api/r/${slug}/orders/${id}`)
        .then((x) => {
          if (stop) return;
          setD(x);
          setErr("");
          const st = x.order.status;
          if (lastStatus.current && lastStatus.current !== st && (st === "pronto" || st === "saiu")) readyAlert();
          lastStatus.current = st;
          document.title = st === "pronto" || st === "saiu" ? `✓ Pedido #${x.order.number} pronto` : `Pedido #${x.order.number}`;
          if (["entregue", "cancelado"].includes(x.order.status)) clearInterval(t);
        })
        .catch((e) => !stop && setErr(e.status === 404 ? "Pedido não encontrado." : "sem-conexao"));
    load();
    t = setInterval(() => !document.hidden && load(), 6000);
    const onVisible = () => !document.hidden && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [slug, id]);

  if (!d && err && err !== "sem-conexao")
    return (
      <main className="grid min-h-dvh place-items-center bg-white p-6 text-center">
        <div>
          <h1 className="text-2xl font-extrabold">{err}</h1>
          <Link href={`/r/${slug}`} className="btn-ghost mt-5">Voltar ao cardápio</Link>
        </div>
      </main>
    );
  if (!d)
    return (
      <main className="mx-auto min-h-dvh max-w-md bg-white px-5 py-10" aria-busy="true">
        <div className="skeleton h-8 w-40 rounded-lg" />
        <div className="skeleton mt-4 h-24 rounded-2xl" />
        <div className="skeleton mt-4 h-40 rounded-2xl" />
      </main>
    );

  const { order: o, restaurant: r, eta, loyalty } = d;
  const ch: "mesa" | "delivery" = o.channel === "delivery" ? "delivery" : "mesa";
  const kind: Ch = o.channel === "delivery" ? (o.pickup ? "retirada" : "delivery") : "mesa";
  const steps = STEPS[kind];
  const current = steps.findIndex((s) => s.key === o.status);
  const color = readable(r.primary_color);
  const cancelled = o.status === "cancelado";
  const done = o.status === "entregue";
  const h0 = HEADLINE[o.status] ?? HEADLINE.novo;
  const pk = PICKUP[o.status] ?? PICKUP.novo;
  const h = kind === "retirada" ? { ...h0, delivery: pk.t, sub: { ...h0.sub, delivery: pk.sub } } : h0;
  const back = `/r/${slug}${ch === "mesa" && o.table_label ? `?mesa=${encodeURIComponent(o.table_label)}` : ch === "delivery" ? "?modo=delivery" : ""}`;

  async function copyPix() {
    try {
      await navigator.clipboard.writeText(r.pix_code || r.pix_key);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md bg-white px-5 pb-10 pt-8" style={{ ["--accent-light" as any]: color, ["--accent-dark" as any]: readableOnDark(color) }}>
      <p className="fs-13.5 font-semibold text-black/55">
        {r.name} · {ch === "mesa" ? `Mesa ${o.table_label}` : o.pickup ? "Retirada no local" : "Entrega"}
      </p>
      <div className="mt-1 flex items-baseline justify-between gap-3">
        <h1 className="fs-15 font-bold text-black/70">Pedido #{o.number}</h1>
        <span className="tnum fs-13.5 text-black/60">enviado às {hhmm(o.created_at)}</span>
      </div>

      <section aria-live="polite" className="mt-5">
        <span
          className="grid h-14 w-14 place-items-center rounded-2xl text-white"
          style={{ background: cancelled ? "#7f1d1d" : done ? "#2f7d4f" : "#172033" }}
        >
          <Icon name={cancelled ? "close" : done ? "check" : o.status === "saiu" ? "bike" : "clock"} size={28} stroke={2} />
        </span>
        <h2 className="mt-4 fs-28 font-extrabold leading-[1.1]">{h[ch]}</h2>
        {h.sub[ch] && <p className="mt-2 fs-15.5 leading-relaxed text-black/65">{h.sub[ch]}</p>}
        {eta && !cancelled && (
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#efefeb] px-3.5 py-2 fs-14.5">
            <Icon name="clock" size={16} />
            <span>
              {kind === "delivery" ? "Chega" : "Fica pronto"} por volta das <b className="tnum">{hhmm(new Date(new Date(o.created_at).getTime() + eta.minutes * 60000).toISOString())}</b>
              <span className="text-black/60"> · previsão</span>
            </span>
          </p>
        )}
      </section>

      {!cancelled && (
        <ol className="mt-7 grid grid-cols-4" aria-label="Etapas do pedido">
          {steps.map((s, i) => {
            const reached = i <= current;
            return (
              <li key={s.key} className="relative flex flex-col items-center text-center" aria-current={i === current ? "step" : undefined}>
                {i > 0 && <span className="absolute right-1/2 top-[11px] h-[3px] w-full rounded-full" style={{ background: reached ? color : "#e6e4de" }} />}
                <span
                  className="relative z-[1] grid h-6 w-6 place-items-center rounded-full text-white ring-4 ring-white"
                  style={{ background: reached ? color : "#d9d6cf" }}
                >
                  {i < current || done ? <Icon name="check" size={13} stroke={3} /> : i === current ? <span className="h-2 w-2 animate-pulse rounded-full bg-white" /> : null}
                </span>
                <span className={`mt-2 fs-12.5 font-semibold ${reached ? "text-ink" : "text-black/60"}`}>{s.label}</span>
              </li>
            );
          })}
        </ol>
      )}

      {err === "sem-conexao" && (
        <p role="status" className="mt-5 flex gap-2 rounded-xl bg-amber-50 px-3 py-2.5 fs-14 text-amber-950">
          <Icon name="alert" size={18} className="mt-0.5" />
          Sem conexão agora. Assim que voltar, esta tela se atualiza sozinha.
        </p>
      )}

      {o.pickup && r.address && !cancelled && !done && (
        <section className="mt-7 flex gap-3 rounded-2xl bg-[#efefeb] p-4">
          <Icon name="pin" size={20} className="mt-0.5 shrink-0" />
          <div className="min-w-0">
            <h3 className="fs-16 font-bold">Onde buscar</h3>
            <p className="mt-0.5 fs-14.5 text-black/70">{r.address}</p>
            <a className="mt-1.5 inline-block fs-14 font-semibold underline underline-offset-2" style={{ color: "var(--accent-ink)" }} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.name} ${r.address}`)}`} target="_blank" rel="noopener">Abrir no mapa</a>
          </div>
        </section>
      )}

      {o.payment === "pix" && r.pix_key && !cancelled && (
        <section className="mt-7 rounded-2xl bg-[#efefeb] p-4">
          <h3 className="fs-16 font-bold">Pague com Pix</h3>
          <p className="mt-1 fs-14 text-black/65">
            {r.pix_code ? (
              <>Copie o código e cole no app do seu banco em <b>Pix copia e cola</b>. O valor de <b className="tnum text-ink">{brl(o.total_cents)}</b> já vem preenchido{r.pix_name ? <> para <b className="text-ink">{r.pix_name}</b></> : null}.</>
            ) : (
              <>Copie a chave, pague <b className="tnum text-ink">{brl(o.total_cents)}</b> no app do seu banco e mostre o comprovante {o.pickup ? "na retirada" : "na entrega"}.</>
            )}
          </p>
          {r.pix_code && <PixQr code={r.pix_code} />}
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-white p-2 pl-3.5 ring-1 ring-black/10">
            <span className="min-w-0 flex-1 truncate font-mono fs-13 text-black/70">{r.pix_code || r.pix_key}</span>
            <button onClick={copyPix} className="btn-dark h-10 shrink-0 px-3.5 fs-14">
              <Icon name={copied ? "check" : "copy"} size={16} />
              {copied ? "Copiado" : r.pix_code ? "Copiar código" : "Copiar"}
            </button>
          </div>
        </section>
      )}

      <section className="mt-7">
        <h3 className="fs-16 font-bold">Seu pedido</h3>
        <ul className="mt-2 divide-y divide-line fs-15">
          {o.items.map((it: any, i: number) => (
            <li key={i} className="flex justify-between gap-3 py-2.5">
              <span>
                <b className="tnum">{it.qty}x</b> {it.name}
                {it.notes ? <span className="block fs-13.5 text-black/55">{it.notes}</span> : null}
              </span>
              <span className="tnum shrink-0">{brl(it.price_cents * it.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-1 space-y-1.5 border-t border-line pt-3 fs-15">
          {ch === "delivery" && (
            <div className="flex justify-between text-black/65"><span>Entrega</span><span className="tnum">{o.delivery_fee_cents ? brl(o.delivery_fee_cents) : "Grátis"}</span></div>
          )}
          {o.discount_cents > 0 && (
            <div className="flex justify-between text-emerald-800"><span>Cupom {o.coupon_code}</span><span className="tnum">-{brl(o.discount_cents)}</span></div>
          )}
          <div className="flex justify-between font-display fs-19 font-bold"><span>Total</span><span className="tnum">{brl(o.total_cents)}</span></div>
          {o.payment && (
            <p className="fs-14 text-black/60">
              Pagamento: {PAYMENT_LABEL[o.payment] ?? o.payment}
              {o.payment === "dinheiro" && o.change_for_cents > 0 ? ` (troco para ${brl(o.change_for_cents)})` : ""}
            </p>
          )}
          {ch === "mesa" && <p className="fs-14 text-black/60">Você paga ao fechar a conta, pelo celular ou com a equipe.</p>}
        </div>
      </section>

      {d.after?.length > 0 && (
        <section className="mt-7 rounded-2xl bg-[#efefeb] p-4" aria-label="Sobremesas">
          <h3 className="fs-16 font-bold">Que tal uma sobremesa?</h3>
          <div className="mt-3 space-y-2">
            {d.after.map((x: any) => (
              <Link key={x.id} href={`${back}${back.includes("?") ? "&" : "?"}prato=${x.id}`} className="flex items-center gap-3 rounded-xl bg-white p-2 pr-3.5">
                {x.image ? <img src={x.image} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" /> : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-black/[0.05]"><Icon name="cake" size={22} /></span>}
                <span className="fs-15 min-w-0 flex-1 font-semibold">{x.name}</span>
                <span className="fs-14.5 tnum shrink-0 font-bold">{brl(x.price_cents)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {loyalty && (
        <section className="mt-7 rounded-2xl p-4 ring-1 ring-black/10" aria-label="Cartão fidelidade">
          <h3 className="fs-16 font-bold">{loyalty.ready ? "Cartão completo! Seu prêmio está liberado" : "Cartão fidelidade"}</h3>
          <p className="mt-1 fs-14 text-black/60">
            {loyalty.ready ? `Peça à equipe: ${loyalty.reward}.` : `Este pedido vira selo quando for entregue. Com ${loyalty.goal} selos você ganha ${loyalty.reward}.`}
          </p>
          <Stamps n={loyalty.stamps} goal={loyalty.goal} color={color} />
        </section>
      )}

      {done && d.iguais?.length > 0 && <Igual slug={slug} order={id} items={d.iguais} color={color} />}

      {(o.status === "pronto" || o.status === "saiu" || done) && <Rate slug={slug} id={id} initial={o.stars} color={color} name={r.name} />}

      <div className="mt-8 flex flex-col gap-2.5">
        {(done || cancelled) && o.items.some((it: any) => it.item_id) ? (
          <button
            onClick={() => {
              // "Pedir de novo": põe os mesmos pratos na sacola (escolhas obrigatórias são pedidas de novo no cardápio)
              const lines = o.items
                .filter((it: any) => it.item_id)
                .map((it: any) => ({
                  itemId: it.item_id,
                  ...(it.half_id ? { half: it.half_id } : {}),
                  qty: it.qty,
                  notes: it.options ? (String(it.notes || "").match(/Obs: (.*)$/)?.[1] ?? "") : String(it.notes || ""),
                  viaAi: false,
                }));
              save(`gia:${slug}:cart`, lines);
              window.location.href = `${back}${back.includes("?") ? "&" : "?"}sacola=1`;
            }}
            className="btn h-[52px] w-full fs-16 text-white"
            style={{ background: color }}
          >
            <Icon name="bag" size={19} /> Pedir de novo
          </button>
        ) : null}
        <Link href={back} className={done || cancelled ? "btn-ghost h-12" : "btn h-[52px] w-full fs-16 text-white"} style={done || cancelled ? undefined : { background: color }}>
          {done || cancelled ? "Ver o cardápio" : "Pedir mais alguma coisa"}
        </Link>
        {ch === "mesa" && o.table_label && !cancelled && (
          <Link href={`/r/${slug}/conta?mesa=${encodeURIComponent(o.table_label)}`} className="btn-ghost h-12">
            <Icon name="receipt" size={18} /> Ver a conta e pagar
          </Link>
        )}
        {r.whatsapp && (
          <a className="btn-ghost h-12" href={`https://wa.me/55${r.whatsapp.replace(/^55/, "")}?text=${encodeURIComponent(`Olá! Sobre meu pedido #${o.number}`)}`}>
            Falar com o restaurante no WhatsApp
          </a>
        )}
      </div>
      {!done && !cancelled && <p className="mt-5 text-center fs-12.5 text-black/60">Esta tela se atualiza sozinha. Pode deixar aberta.</p>}
    </main>
  );
}


/** QR code do Pix (para pagar de outro celular ou no computador). */
function PixQr({ code }: { code: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let on = true;
    import("qrcode").then((Q) => Q.toDataURL(code, { margin: 1, width: 440, errorCorrectionLevel: "M" })).then((u) => on && setSrc(u)).catch(() => {});
    return () => { on = false; };
  }, [code]);
  return src ? <img src={src} alt="QR code do Pix com o valor do pedido" width={176} height={176} className="mx-auto mt-3 rounded-xl bg-white p-2" /> : <div className="skeleton mx-auto mt-3 h-44 w-44 rounded-xl" />;
}
