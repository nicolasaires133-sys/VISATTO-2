"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, resizeImage } from "@/lib/client";
import { brl } from "@/lib/format";
import { CARDAPIOS_MODELO } from "@/lib/cardapiosModelo";
import { readMenuText } from "@/lib/lerCardapio";
import { PageHead } from "../ui";
import { usePainel } from "../ctx";
import Icon from "@/components/Icon";

type Imported = { categories: { name: string; items: { name: string; description: string; price_cents: number; serves: number; tags: string[] }[] }[] };

export default function Importar() {
  const router = useRouter();
  const { aiEnabled } = usePainel();
  const [mode, setMode] = useState<"texto" | "foto">("texto");
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [preview, setPreview] = useState<Imported | null>(null);

  async function add(files: FileList | null) {
    if (!files) return;
    const next = [...photos];
    for (const f of Array.from(files).slice(0, 4 - photos.length)) next.push(await resizeImage(f, 1600, 0.85));
    setPhotos(next);
  }

  function readText(t = text) {
    setErr("");
    const m = readMenuText(t);
    if (!m.categories.length) return setErr("Não encontramos pratos com preço nesse texto. Coloque um prato por linha, com o preço no fim, como no exemplo.");
    setPreview(m);
  }
  // lista pronta: um toque põe na caixa, outro tira; o que a pessoa já escreveu fica
  function starter(t: string) {
    setErr("");
    setText((v) => (v.includes(t) ? v.replace(t, "").replace(/\n{3,}/g, "\n\n").trim() : [v.trim(), t].filter(Boolean).join("\n\n")));
  }
  async function readFile(f?: File) {
    if (!f) return;
    if (/\.(xlsx?|ods|pdf|docx?)$/i.test(f.name)) return setErr("Esse tipo de arquivo ainda não dá para ler direto. Na planilha, use Arquivo, Salvar como, CSV. Ou copie a lista e cole aqui.");
    if (f.size > 1_000_000) return setErr("Arquivo grande demais. Envie até 1 MB.");
    const buf = await f.arrayBuffer();
    let t = new TextDecoder("utf-8").decode(buf);
    if (t.includes("\uFFFD")) t = new TextDecoder("windows-1252").decode(buf); // CSV do Excel em português
    setText(t);
    readText(t);
  }

  async function read() {
    setBusy(true);
    setErr("");
    try {
      setPreview(await api("/api/painel/import", { body: { images: photos } }));
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy(false);
  }

  async function saveAll() {
    if (!preview) return;
    setBusy(true);
    try {
      await api("/api/painel/import/save", { body: preview });
      router.push("/painel/cardapio");
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  }

  function edit(ci: number, ii: number, patch: any) {
    setPreview((p) => {
      if (!p) return p;
      const c = structuredClone(p);
      Object.assign(c.categories[ci].items[ii], patch);
      return c;
    });
  }
  function removeItem(ci: number, ii: number) {
    setPreview((p) => {
      if (!p) return p;
      const c = structuredClone(p);
      c.categories[ci].items.splice(ii, 1);
      c.categories = c.categories.filter((x) => x.items.length);
      return c;
    });
  }

  const total = preview?.categories.reduce((s, c) => s + c.items.length, 0) ?? 0;

  return (
    <div className="max-w-3xl">
      <PageHead title="Importar cardápio" sub="Cole a sua lista de pratos e o cardápio se monta sozinho. Você confere tudo antes de salvar." />
      {aiEnabled && !preview && (
        <div className="mt-5 inline-flex rounded-xl bg-black/[0.05] p-1 text-[14px] font-semibold" role="tablist" aria-label="De onde vem o cardápio">
          {([["texto", "Texto ou planilha"], ["foto", "Foto do cardápio"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => { setMode(k); setErr(""); }} className={`rounded-lg px-3.5 py-2 ${mode === k ? "bg-white shadow-sm" : "text-black/60"}`}>{l}</button>
          ))}
        </div>
      )}

      {!preview && mode === "texto" && (
        <div className="card mt-5 p-5">
          <p className="label" id="imp-modelos">Está começando do zero? Use uma lista de exemplo</p>
          <div className="mb-5 flex flex-wrap gap-2" role="group" aria-labelledby="imp-modelos">
            {CARDAPIOS_MODELO.map((m) => {
              const on = text.includes(m.texto);
              return (
                <button key={m.id} type="button" aria-pressed={on} onClick={() => starter(m.texto)} className={`flex h-11 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold ${on ? "bg-ink text-white" : "bg-black/5 text-ink hover:bg-black/10"}`}>
                  {on && <Icon name="check" size={16} stroke={2.4} />} {m.nome}
                </button>
              );
            })}
          </div>
          <label className="label" htmlFor="imp-texto">Lista de pratos</label>
          <textarea id="imp-texto" className="input min-h-64 font-mono text-[14px] leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} placeholder={"PIZZAS\nCalabresa - calabresa, cebola e orégano - 45,90\nMargherita ........ R$ 42,00\n\nBEBIDAS\nCoca-Cola lata 6,00"} />
          <p className="mt-2 text-[13.5px] text-black/60">Um prato por linha, com o preço no fim. Uma linha sem preço vira categoria, ou a descrição do prato de cima.</p>
          {CARDAPIOS_MODELO.some((m) => text.includes(m.texto)) && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[14px] text-amber-950">Os pratos e preços da lista são só um exemplo. Troque pelos seus antes de salvar.</p>}
          {err && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[14px] text-red-800">{err}</p>}
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button onClick={() => readText()} disabled={!text.trim()} className="btn-primary h-12 px-6 disabled:opacity-50">Montar cardápio</button>
            <label className="btn-ghost h-12 cursor-pointer px-4 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2">
              <Icon name="upload" size={17} /> Enviar planilha (CSV)
              <input type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" className="sr-only" onChange={(e) => { readFile(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
          </div>
        </div>
      )}

      {!preview && mode === "foto" && (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Até 4 fotos do cardápio impresso">
            {photos.map((p, i) => (
              <div key={i} className="relative">
                <img src={p} alt="" className="aspect-[3/4] w-full rounded-xl object-cover ring-1 ring-black/10" />
                <button onClick={() => setPhotos(photos.filter((_, j) => j !== i))} aria-label="Remover foto" className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-white shadow"><Icon name="close" size={14} /></button>
              </div>
            ))}
            {photos.length < 4 && (
              <label className="grid aspect-[3/4] cursor-pointer place-items-center rounded-xl border-2 border-dashed border-black/15 text-center text-sm text-black/60 hover:border-ink">
                <span><Icon name="camera" size={22} className="mx-auto mb-1" />Adicionar foto</span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => add(e.target.files)} />
              </label>
            )}
          </div>
          {err && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
          <button onClick={read} disabled={!photos.length || busy || !aiEnabled} className="btn-primary mt-5 px-6 py-3">
            {busy ? "Lendo o cardápio... (até 1 minuto)" : "Ler cardápio com IA"}
          </button>
        </>
      )}

      {preview && (
        <div className="mt-6">
          <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <p><b>{total} pratos</b> em {preview.categories.length} categorias. Confira e corrija o que precisar.</p>
            <div className="flex gap-2">
              <button className="btn-ghost" onClick={() => setPreview(null)}>Voltar</button>
              <button className="btn-primary" disabled={busy || !total} onClick={saveAll}>{busy ? "Salvando..." : "Salvar no cardápio"}</button>
            </div>
          </div>
          {err && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
          <div className="mt-5 space-y-6">
            {preview.categories.map((c, ci) => (
              <section key={ci}>
                <input
                  className="mb-2 w-full bg-transparent text-lg font-extrabold outline-none"
                  value={c.name}
                  onChange={(e) =>
                    setPreview((p) => {
                      const x = structuredClone(p!);
                      x.categories[ci].name = e.target.value;
                      return x;
                    })
                  }
                />
                <div className="card divide-y divide-black/5">
                  {c.items.map((it, ii) => (
                    <div key={ii} className="grid gap-2 p-3 sm:grid-cols-[1fr_110px_auto]">
                      <div className="space-y-1">
                        <input className="w-full font-semibold outline-none" value={it.name} onChange={(e) => edit(ci, ii, { name: e.target.value })} />
                        <input className="w-full text-sm text-black/60 outline-none" value={it.description} onChange={(e) => edit(ci, ii, { description: e.target.value })} placeholder="descrição" />
                      </div>
                      <input
                        className="input h-10"
                        inputMode="decimal"
                        defaultValue={(it.price_cents / 100).toFixed(2).replace(".", ",")}
                        onBlur={(e) => edit(ci, ii, { price_cents: Math.round(Number(e.target.value.replace(",", ".")) * 100) || 0 })}
                        title={brl(it.price_cents)}
                      />
                      <button onClick={() => removeItem(ci, ii)} className="text-sm text-black/60 hover:text-red-700">remover</button>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
