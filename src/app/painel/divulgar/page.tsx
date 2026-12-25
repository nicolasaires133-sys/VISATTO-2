"use client";
// Divulgar: transforma um prato do cardápio em arte pronta para o Instagram e o WhatsApp.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import { api } from "@/lib/client";
import { artePrato, entregar, ESTILOS, FORMATOS, type Estilo, type Formato } from "@/lib/arte";
import { brl, type MenuItem } from "@/lib/format";
import { basePrice, promoActive } from "@/lib/options";
import { usePainel } from "../ctx";
import { Notice, PageHead } from "../ui";

const CHAMADAS = ["Hoje tem", "O mais pedido", "Novidade da casa", "Só hoje", "Vem provar"];

export default function Divulgar() {
  const { restaurant: r, toast } = usePainel();
  const [items, setItems] = useState<MenuItem[] | null>(null);
  const [id, setId] = useState("");
  const [q, setQ] = useState("");
  const [formato, setFormato] = useState<Formato>("post");
  const [estilo, setEstilo] = useState<Estilo>("foto");
  const [chamada, setChamada] = useState(CHAMADAS[0]);
  const [preco, setPreco] = useState(true);
  const [comQr, setComQr] = useState(true);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null);
  const turn = useRef(0);

  useEffect(() => {
    api<{ items: MenuItem[] }>("/api/painel/items").then((d) => {
      const l = d.items.filter((i) => i.image && i.available);
      setItems(l);
      setId((l.find((i) => i.featured) ?? l[0])?.id ?? "");
    }).catch((e) => { setErr(e.message); setItems([]); });
    try { setCanShare(Boolean(navigator.canShare?.({ files: [new File([""], "a.png", { type: "image/png" })] }))); } catch {}
  }, []);
  const it = items?.find((i) => i.id === id);
  const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const list = useMemo(() => (items ?? []).filter((i) => plain(i.name).includes(plain(q.trim()))), [items, q]);

  useEffect(() => {
    if (!it || !cv.current) return;
    const n = ++turn.current, tmp = document.createElement("canvas");
    setErr("");
    const promo = promoActive(it.promo ?? null, it.price_cents);
    const t = setTimeout(() => {
      artePrato(tmp, {
        formato, estilo, foto: it.image!, chamada: chamada.trim(), nome: it.name, loja: r.name, logo: r.logo_url || undefined, cor: r.primary_color,
        preco: preco ? brl(basePrice(it)) : "", antes: preco && promo ? brl(it.price_cents) : undefined, comQr, url: `${window.location.origin}/r/${r.slug}?prato=${it.id}`,
      }).then(() => {
        if (n !== turn.current || !cv.current) return;
        cv.current.width = tmp.width; cv.current.height = tmp.height;
        cv.current.getContext("2d")!.drawImage(tmp, 0, 0);
      }).catch((e) => n === turn.current && setErr(e.message));
    }, 120);
    return () => clearTimeout(t);
  }, [it, formato, estilo, chamada, preco, comQr, r]);

  async function out(share: boolean) {
    if (!cv.current || !it) return;
    setBusy(true);
    try {
      await entregar(cv.current, `${plain(it.name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${formato}.png`, share);
      if (!share) toast("Imagem baixada");
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  }
  const seg = (on: boolean) => `min-h-11 rounded-xl px-3.5 text-[14px] font-semibold transition-colors ${on ? "bg-ink text-white" : "bg-black/5 text-ink hover:bg-black/10"}`;

  return (
    <div>
      <PageHead title="Divulgar" sub="Escolha um prato e a arte sai pronta para o Instagram e o WhatsApp, com a sua cor, o preço e o QR do prato." />
      {items && items.length === 0 ? (
        <div className="card mt-6 p-6 text-[15px]">
          <p>Para criar a arte, o prato precisa ter foto ou 3D.</p>
          <Link href="/painel/cardapio" className="btn-primary mt-4 h-11 px-4">Pôr fotos no cardápio</Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,400px)] [&>*]:min-w-0">
          <div className="space-y-5">
            <section className="card p-5">
              <h2 className="text-[17px] font-bold">1. Prato</h2>
              {(items?.length ?? 0) > 12 && <input className="input mt-3" type="search" aria-label="Buscar prato" placeholder="Buscar prato" value={q} onChange={(e) => setQ(e.target.value)} />}
              <div className="mt-3 grid max-h-[290px] grid-cols-3 gap-2 overflow-y-auto p-0.5 sm:grid-cols-5" role="radiogroup" aria-label="Prato">
                {!items && [0, 1, 2, 3, 4].map((i) => <span key={i} className="skeleton aspect-square rounded-xl" />)}
                {list.map((i) => (
                  <button key={i.id} type="button" role="radio" aria-checked={i.id === id} onClick={() => setId(i.id)} className={`overflow-hidden rounded-xl text-left ring-1 ${i.id === id ? "ring-2 ring-ink" : "ring-black/10"}`}>
                    <img src={i.image} alt="" loading="lazy" className="aspect-square w-full bg-[#efe9e0] object-cover" />
                    <span className="line-clamp-2 block px-2 py-1.5 text-[12.5px] font-semibold leading-tight">{i.name}</span>
                  </button>
                ))}
              </div>
            </section>
            <section className="card space-y-5 p-5">
              <h2 className="text-[17px] font-bold">2. Arte</h2>
              <div>
                <p className="label" id="d-fmt">Formato</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="d-fmt">
                  {(Object.keys(FORMATOS) as Formato[]).map((k) => (
                    <button key={k} type="button" role="radio" aria-checked={formato === k} onClick={() => setFormato(k)} className={seg(formato === k)}>{FORMATOS[k].nome} <span className="font-normal opacity-75">{FORMATOS[k].uso}</span></button>
                  ))}
                </div>
              </div>
              <div>
                <p className="label" id="d-est">Estilo</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="d-est">
                  {(Object.keys(ESTILOS) as Estilo[]).map((k) => (
                    <button key={k} type="button" role="radio" aria-checked={estilo === k} onClick={() => setEstilo(k)} className={seg(estilo === k)}>{ESTILOS[k]}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label" htmlFor="d-cham">Chamada</label>
                <input id="d-cham" className="input" maxLength={36} value={chamada} onChange={(e) => setChamada(e.target.value)} placeholder="Vazio para não usar" />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {CHAMADAS.map((c) => <button key={c} type="button" onClick={() => setChamada(c)} className="min-h-9 rounded-full bg-black/5 px-3 text-[13px] font-semibold hover:bg-black/10">{c}</button>)}
                </div>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <label className="flex min-h-11 items-center gap-2.5 text-[15px] font-semibold"><input type="checkbox" className="h-5 w-5" checked={preco} onChange={(e) => setPreco(e.target.checked)} /> Mostrar o preço</label>
                <label className="flex min-h-11 items-center gap-2.5 text-[15px] font-semibold"><input type="checkbox" className="h-5 w-5" checked={comQr} onChange={(e) => setComQr(e.target.checked)} /> Pôr o QR do prato</label>
              </div>
            </section>
          </div>
          <div className="lg:sticky lg:top-6 lg:self-start">
            <canvas ref={cv} role="img" aria-label={it ? `Arte de ${it.name}` : "Arte"} className={`mx-auto block w-full rounded-2xl bg-black/5 shadow-[0_24px_50px_-30px_rgba(23,32,51,.6)] ${formato === "story" ? "max-w-[300px]" : ""}`} style={{ aspectRatio: `${FORMATOS[formato].w} / ${FORMATOS[formato].h}` }} />
            {err && <div className="mt-3"><Notice tone="error">{err}</Notice></div>}
            <div className="mt-4 flex gap-2">
              <button type="button" disabled={busy || !it} onClick={() => out(false)} className="btn-primary h-12 flex-1"><Icon name="download" size={18} /> Baixar imagem</button>
              {canShare && <button type="button" disabled={busy || !it} onClick={() => out(true)} className="btn-dark h-12 px-4"><Icon name="share" size={18} /> Compartilhar</button>}
            </div>
            {it?.model_status === "pronto" && it.model_published && (
              <div className="mt-4 rounded-2xl bg-cream p-4">
                <p className="text-[15px] font-bold">Este prato em 3D no seu site</p>
                <p className="mt-0.5 text-[13.5px] text-black/60">Copie o código e mande para quem cuida do seu site. O prato gira na página, com o preço e o botão para ver na mesa.</p>
                <button type="button" className="btn-dark mt-3 h-11 w-full" onClick={async () => { try { await navigator.clipboard.writeText(`<iframe src="${window.location.origin}/r/${r.slug}/incorporar/${it.id}" title="${it.name.replace(/["<>]/g, "")} em 3D" width="100%" height="460" style="border:0;border-radius:20px;max-width:480px" loading="lazy"></iframe>`); toast("Código copiado"); } catch { setErr("Não deu para copiar neste navegador."); } }}><Icon name="copy" size={17} /> Copiar código do 3D</button>
              </div>
            )}
            <p className="mt-2 text-[13px] text-black/60">No Instagram, ponha também o link do cardápio na bio: no feed, o QR só funciona para quem vê em outra tela.</p>
          </div>
        </div>
      )}
    </div>
  );
}
