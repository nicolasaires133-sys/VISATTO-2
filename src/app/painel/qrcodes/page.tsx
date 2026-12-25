"use client";
import { ComoUsar } from "../ajuda-ui";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { usePainel } from "../ctx";
import Icon from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { arteMesa, CARTOES, entregar, type CartaoEstilo } from "@/lib/arte";
import { readable } from "@/lib/color";
import { PageHead } from "../ui";

export default function QRCodes() {
  const { restaurant: r, waiter, toast } = usePainel();
  const [origin, setOrigin] = useState("");
  const [tables, setTables] = useState(10);
  const [codes, setCodes] = useState<{ label: string; url: string; svg: string }[]>([]);
  const [copied, setCopied] = useState("");
  // imprimir uma mesa só: os outros cartões somem da impressão
  const [only, setOnly] = useState<string | null>(null);
  useEffect(() => {
    if (!only) return;
    const done = () => setOnly(null);
    window.addEventListener("afterprint", done);
    const t = setTimeout(() => window.print(), 60);
    return () => { clearTimeout(t); window.removeEventListener("afterprint", done); };
  }, [only]);
  const tagline = waiter ? "Aponte a câmera, veja o cardápio e peça ajuda ao nosso garçom virtual" : "Aponte a câmera do celular, veja os pratos na sua mesa e faça o pedido";

  const [style, setStyle] = useState<CartaoEstilo>("classico");
  const [busy, setBusy] = useState("");
  const dark = style !== "classico";
  /** Cartão da mesa em imagem (PNG, 1200 × 1600) para mandar para a gráfica ou imprimir em tamanho maior. */
  async function download(c: { label: string; url: string }) {
    setBusy(c.label);
    try {
      const cv = document.createElement("canvas");
      await arteMesa(cv, { estilo: style, loja: r.name, logo: r.logo_url || undefined, cor: r.primary_color, label: c.label, url: c.url, frase: tagline });
      await entregar(cv, `qr-${c.label.toLowerCase().replace(/\s+/g, "-")}.png`, false);
    } catch (e: any) { toast(e.message); }
    setBusy("");
  }

  useEffect(() => setOrigin(window.location.origin), []);

  const deliveryUrl = `${origin}/r/${r.slug}?modo=delivery`;

  useEffect(() => {
    if (!origin) return;
    (async () => {
      const list = [];
      for (let i = 1; i <= tables; i++) {
        const url = `${origin}/r/${r.slug}?mesa=${i}`;
        list.push({ label: `Mesa ${i}`, url, svg: await QRCode.toString(url, { type: "svg", margin: 1, width: 220 }) });
      }
      setCodes(list);
    })();
  }, [origin, tables, r.slug]);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied(""), 1500);
    } catch {}
  }

  return (
    <div>
      <PageHead title="QR codes e links" sub="Um QR por mesa: o pedido já chega com o número da mesa."><ComoUsar tela="qrcodes" /></PageHead>
      <div className="no-print">
        {r.delivery_enabled && (
          <div className="card mt-6 space-y-3 p-5">
            <h2 className="text-[17px] font-bold">Link para entrega</h2>
            <p className="text-[14px] text-black/60">Coloque na bio do Instagram, no status do WhatsApp e nas sacolas de entrega.</p>
            <div className="flex gap-2">
              <input readOnly aria-label="Link do cardápio para entrega" className="input" value={deliveryUrl} onFocus={(e) => e.target.select()} />
              <button onClick={() => copy(deliveryUrl)} className="btn-dark shrink-0">
                <Icon name={copied === deliveryUrl ? "check" : "copy"} size={16} />
                {copied === deliveryUrl ? "Copiado" : "Copiar"}
              </button>
            </div>
          </div>
        )}

        <section className="mt-6 grid gap-3 md:grid-cols-2" aria-label="Outras telas">
          {([
            ["video", "Cardápio na TV", "Os pratos passam na TV do salão, girando em 3D, com o preço e o QR. Abra este link no navegador da TV ou de um computador ligado nela e toque uma vez para preencher a tela.", `${origin}/r/${r.slug}/tv`],
            ["clock", "Fila de espera na porta", r.booking?.fila ? "Imprima o QR e ponha na entrada. O cliente entra na fila pelo celular, que toca quando a mesa fica pronta." : "Ligue em Configurações, em Reserva e fila de espera. O cliente entra na fila pelo celular, que toca quando a mesa fica pronta.", `${origin}/r/${r.slug}/fila`],
            ...(r.dine_in_enabled ? [["phone", "Tablet no balcão", "O cliente pede sozinho no tablet. Depois de um tempo parado, a tela volta ao começo e apaga os dados de quem usou. O pedido chega com o nome dele.", `${origin}/r/${r.slug}?mesa=Totem&totem=1`]] : []),
          ] as [string, string, string, string][]).map(([ic, tt, d, url]) => (
            <div key={tt} className="card flex flex-col p-5">
              <h2 className="flex items-center gap-2 text-[17px] font-bold"><Icon name={ic} size={19} /> {tt}</h2>
              <p className="mt-1 flex-1 text-[14px] text-black/60">{d}</p>
              <div className="mt-3 flex gap-2">
                <a href={url} target="_blank" rel="noopener" className="btn-dark h-11 flex-1">Abrir</a>
                {ic === "clock" && r.booking?.fila && <button type="button" disabled={busy === "Fila de espera"} onClick={() => download({ label: "Fila de espera", url })} className="btn-ghost h-11 flex-1"><Icon name="qr" size={16} /> Baixar QR</button>}
                <button type="button" onClick={() => copy(url)} className="btn-ghost h-11 flex-1"><Icon name={copied === url ? "check" : "copy"} size={16} /> {copied === url ? "Copiado" : "Copiar link"}</button>
              </div>
            </div>
          ))}
        </section>

        <div className="mt-6 flex flex-wrap items-end gap-3">
          <div>
            <label className="label" htmlFor="q-mesas">Quantas mesas?</label>
            <input id="q-mesas" className="input w-28" type="number" inputMode="numeric" min={1} max={100} value={tables} onChange={(e) => setTables(Math.min(100, Math.max(1, Number(e.target.value) || 1)))} />
          </div>
          <div>
            <p className="label" id="q-est">Estilo do cartão</p>
            <div className="flex rounded-xl bg-black/[0.05] p-1 text-[14px] font-semibold" role="radiogroup" aria-labelledby="q-est">
              {(Object.keys(CARTOES) as CartaoEstilo[]).map((k) => (
                <button key={k} type="button" role="radio" aria-checked={style === k} onClick={() => setStyle(k)} className={`min-h-[38px] rounded-lg px-3 ${style === k ? "bg-white shadow-sm" : "text-black/60"}`}>{CARTOES[k]}</button>
              ))}
            </div>
          </div>
          <button onClick={() => window.print()} className="btn-primary h-[46px]">
            <Icon name="printer" size={17} /> Imprimir todos
          </button>
        </div>
        <p className="mt-2 text-[13px] text-black/60">Cada QR abre o cardápio já na mesa certa: o pedido chega na cozinha com o número da mesa. Imprima todos de uma vez, uma mesa só (botão em cada cartão) ou baixe a imagem para mandar à gráfica. Dica: papel mais grosso ou plastificado.</p>
      </div>

      <div className={`mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 print:gap-3 ${only ? "print:block" : "print:grid-cols-3"}`}>
        {codes.map((c) => (
          <div key={c.label} className={`card paper break-inside-avoid p-4 text-center print:rounded-none print:ring-1 print:ring-black/40 ${only && only !== c.label ? "print:hidden" : ""} ${only === c.label ? "print:mx-auto print:w-[100mm] print:p-8" : ""}`}>
            <div className="rounded-2xl p-3.5 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]" style={dark ? { background: style === "cor" ? readable(r.primary_color || "#cc4a24") : "#0f1522", color: "#fff" } : undefined}>
              {r.logo_url && <img src={r.logo_url} alt="" className="mx-auto mb-1.5 h-9 w-9 rounded-lg bg-white object-cover" />}
              <p className="truncate font-display text-[15px] font-bold">{r.name}</p>
              <div className="mx-auto my-2 w-full max-w-[180px] overflow-hidden rounded-xl bg-white [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: c.svg }} />
              <p className="font-display text-[22px] font-extrabold leading-none">{c.label}</p>
              <p className={`mt-1.5 text-[12.5px] leading-snug ${dark ? "text-white/90" : "text-black/65"}`}>{tagline}</p>
              <p className={`mt-2 flex items-center justify-center gap-1 text-[10px] ${dark ? "text-white/80" : "text-black/60"}`}><LogoMark size={11} /> Visatto</p>
            </div>
            <div className="no-print mt-3 flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setOnly(c.label)} className="btn-ghost h-9 min-w-[6rem] flex-1 px-2 text-[13px]" aria-label={`Imprimir só o QR da ${c.label}`}>
                <Icon name="printer" size={15} /> Imprimir
              </button>
              <button type="button" disabled={busy === c.label} onClick={() => download(c)} className="btn-ghost h-9 min-w-[6rem] flex-1 px-2 text-[13px]" aria-label={`Baixar a imagem do QR da ${c.label}`}>
                <Icon name="download" size={15} /> Baixar
              </button>
            </div>
            <a href={c.url} target="_blank" rel="noopener" className="no-print mt-2 block truncate text-[11.5px] text-black/65 underline-offset-2 hover:underline">{c.url.replace(/^https?:\/\//, "")}</a>
          </div>
        ))}
      </div>
    </div>
  );
}
