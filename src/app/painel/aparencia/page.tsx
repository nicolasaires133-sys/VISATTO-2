"use client";
// A cara do cardápio: o dono coloca a logo, o Visatto tira as cores dela e a prévia ao lado muda na hora, antes de salvar.
import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { ComoUsar } from "../ajuda-ui";
import { usePainel } from "../ctx";
import { Dialog, PageHead } from "../ui";
import { TemaCartoes } from "../Tema";
import { api, dataUrlToBlob, logoQuadrada, resizeImage, uploadFile } from "@/lib/client";
import { readable } from "@/lib/color";
import { coresDaLogo, type CoresLogo } from "@/lib/coresLogo";
import { INTERFACES, lerInterface, type InterfaceId } from "@/lib/interfaces";
import { mesaImg, SUPERFICIES } from "@/lib/superficie";

type F = { menu_ui: string; menu_theme: string; menu_style: string; surface: string; primary_color: string; brand2: string; logo_url: string; cover_url: string };
const ler = (r: any): F => ({ menu_ui: lerInterface(r.menu_ui), menu_theme: r.menu_theme || "claro", menu_style: r.menu_style || "moderno", surface: r.surface || "madeira", primary_color: r.primary_color || "#cc4a24", brand2: r.brand2 || "", logo_url: r.logo_url || "", cover_url: r.cover_url || "" });

export default function Aparencia() {
  const { restaurant: r, reload, toast } = usePainel();
  const [f, setF] = useState<F>(() => ler(r));
  const [salvo, setSalvo] = useState<F>(() => ler(r));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [envio, setEnvio] = useState<"" | "logo" | "cover">("");
  const [fotoErr, setFotoErr] = useState("");
  const [cores, setCores] = useState<CoresLogo | null>(null);
  const [ver, setVer] = useState(false);
  const [largo, setLargo] = useState(false); // a prévia ao lado só carrega onde cabe
  useEffect(() => { const m = window.matchMedia("(min-width: 1024px)"), g = () => setLargo(m.matches); g(); m.addEventListener("change", g); return () => m.removeEventListener("change", g); }, []);
  const dirty = JSON.stringify(f) !== JSON.stringify(salvo);
  const set = (p: Partial<F>) => { setF((x) => ({ ...x, ...p })); setMsg(null); };

  // cores da logo que já estava salva
  useEffect(() => { if (r.logo_url) coresDaLogo(r.logo_url).then(setCores); }, [r.logo_url]);
  useEffect(() => {
    if (!dirty) return;
    const w = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", w);
    return () => window.removeEventListener("beforeunload", w);
  }, [dirty]);

  async function foto(kind: "logo" | "cover", file?: File) {
    if (!file) return;
    const k = kind === "logo" ? "logo_url" : "cover_url", antes = f[k];
    setFotoErr("");
    setEnvio(kind);
    try {
      const img = await (kind === "logo" ? logoQuadrada(file) : resizeImage(file, 1600, 0.86));
      if (kind === "logo") {
        const c = await coresDaLogo(img);
        setCores(c);
        // a logo chegou: o cardápio já se veste com as cores dela
        set({ logo_url: img, ...(c ? { primary_color: c.c1, brand2: c.c2 } : {}) });
      } else set({ cover_url: img });
      set({ [k]: await uploadFile(dataUrlToBlob(img), kind === "logo" ? "logo.jpg" : "capa.jpg") } as Partial<F>);
    } catch (e: any) {
      setFotoErr(e.message || "Não deu para enviar a foto. Tente de novo.");
      set({ [k]: antes } as Partial<F>);
    }
    setEnvio("");
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await api("/api/painel/restaurant", { method: "PUT", body: f });
      setSalvo(f);
      await reload();
      setMsg({ ok: true, text: "Alterações salvas." });
      toast("Seu cardápio já está com a cara nova");
    } catch (e: any) { setMsg({ ok: false, text: e.message }); }
    setBusy(false);
  }
  const usarLogo = () => cores && set({ primary_color: cores.c1, brand2: cores.c2 });
  const combinando = !!cores && f.primary_color === cores.c1 && f.brand2 === cores.c2;

  return (
    <>
      <form onSubmit={save} className="pb-24">
        <PageHead title="Aparência" sub="A cara do seu cardápio. A prévia muda na hora; o cliente só vê depois que você salvar."><ComoUsar tela="aparencia" /></PageHead>
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-5">
            <section className="card space-y-4 p-5" aria-label="Fotos da loja">
              <div>
                <h2 className="text-[18px] font-extrabold">Sua logo e sua capa</h2>
                <p className="mt-1 text-[14px] text-black/60">Coloque a logo e o cardápio pega as cores dela sozinho.</p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                {f.logo_url ? <img src={f.logo_url} alt="Logo" className="h-24 w-24 rounded-3xl bg-[#ffffff] object-cover ring-1 ring-black/10" /> : <span className="grid h-24 w-24 place-items-center rounded-3xl text-[38px] font-extrabold text-white" style={{ background: readable(f.primary_color) }}>{(r.name || "?").slice(0, 1).toUpperCase()}</span>}
                <div className="flex min-w-0 flex-1 basis-52 flex-wrap gap-2">
                  <label className={`${f.logo_url ? "btn-ghost" : "btn-dark"} h-12 cursor-pointer px-4 text-[15px]`}><Icon name="image" size={18} /> {envio === "logo" ? "Enviando..." : f.logo_url ? "Trocar a logo" : "Colocar a logo"}<input type="file" accept="image/*" className="sr-only" onChange={(e) => foto("logo", e.target.files?.[0])} disabled={!!envio} /></label>
                  {f.logo_url && <button type="button" onClick={() => { set({ logo_url: "" }); setCores(null); }} className="btn-ghost h-12 px-4 text-[14px] text-red-700">Tirar a logo</button>}
                </div>
              </div>
              {f.logo_url && cores && (
                <div className="rounded-2xl bg-cream p-4" data-cores-logo>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[15px] font-bold">Cores da sua logo</p>
                    {combinando ? <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-leaf"><Icon name="check" size={16} stroke={2.4} /> Seu cardápio combina com a logo</span> : <button type="button" onClick={usarLogo} className="btn-primary h-11 px-4 text-[14.5px]"><Icon name="palette" size={17} /> Combinar com a minha logo</button>}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2.5" role="group" aria-label="Escolher a cor principal pela logo">
                    {cores.cores.map((c) => <button key={c} type="button" aria-label={`Usar ${c} como cor principal`} aria-pressed={f.primary_color === c} onClick={() => set({ primary_color: c, brand2: cores.cores.find((x) => x !== c && x === cores.c1) ?? (c === cores.c1 ? cores.c2 : "") })} className="grid h-12 w-12 place-items-center rounded-full ring-1 ring-black/15" style={{ background: c }}>{f.primary_color === c && <Icon name="check" size={19} stroke={3} className="text-white drop-shadow" />}</button>)}
                  </div>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <Cor id="a-cor" label="Cor da marca" text="Botões, preços e destaques." value={f.primary_color} onChange={(v) => set({ primary_color: v })} />
                <Cor id="a-cor2" label="Segunda cor" text="Só um detalhe. Pode deixar sem." value={f.brand2} onChange={(v) => set({ brand2: v })} vazio />
              </div>
              {readable(f.primary_color) !== f.primary_color.toLowerCase() && <p className="text-[13.5px] text-black/60">Essa cor é clara para letras. Nos botões e preços ela fica um pouco mais escura, para o cliente ler bem.</p>}
              <div className="border-t border-line pt-4">
                {f.cover_url && <img src={f.cover_url} alt="Foto de capa" className="mb-3 h-32 w-full rounded-2xl object-cover" />}
                <div className="flex flex-wrap gap-2">
                  <label className="btn-ghost h-11 cursor-pointer px-3.5 text-[14px]"><Icon name="image" size={17} /> {envio === "cover" ? "Enviando..." : f.cover_url ? "Trocar a capa" : "Colocar foto de capa"}<input type="file" accept="image/*" className="sr-only" onChange={(e) => foto("cover", e.target.files?.[0])} disabled={!!envio} /></label>
                  {f.cover_url && <button type="button" onClick={() => set({ cover_url: "" })} className="btn-ghost h-11 px-3.5 text-[14px] text-red-700">Tirar a capa</button>}
                </div>
                <p className="mt-2 text-[13px] text-black/60">Uma foto deitada da fachada, do salão ou de um prato bonito.</p>
              </div>
              {fotoErr && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-[14px] text-red-800">{fotoErr}</p>}
            </section>

            <section className="card space-y-4 p-5" aria-label="Interface do cardápio">
              <div>
                <h2 className="text-[18px] font-extrabold">Interface</h2>
                <p className="mt-1 text-[14px] text-black/60">Seis jeitos de mostrar os pratos, sempre com as suas cores.</p>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Interface do cardápio">
                {INTERFACES.map((x) => (
                  <button key={x.id} type="button" role="radio" aria-checked={f.menu_ui === x.id} onClick={() => set({ menu_ui: x.id, ...(x.id === "revista" && f.menu_style === "moderno" ? { menu_style: "elegante" } : {}) })} className={`min-w-0 overflow-hidden rounded-2xl text-left ring-1 transition active:scale-[0.98] ${f.menu_ui === x.id ? "ring-2 ring-ink" : "ring-black/10"}`}>
                    <Mini id={x.id} f={f} />
                    <span className="block px-3 pb-3 pt-2"><b className="block text-[15px]">{x.nome}</b><span className="block text-[13px] leading-snug text-black/60">{x.desc}</span></span>
                  </button>
                ))}
              </div>
            </section>

            <section className="card space-y-4 p-5" aria-label="Aparência do cardápio">
              <h2 className="text-[18px] font-extrabold">Fundo, letra e mesa</h2>
              <Escolha label="Fundo" value={f.menu_theme} onChange={(v) => set({ menu_theme: v })} opts={[["claro", "Claro", "De dia"], ["escuro", "Escuro", "Bares e noite"], ["auto", "Automático", "Segue o celular"]]} />
              <fieldset>
                <legend className="label">Letra dos títulos</legend>
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Letra dos títulos">
                  {([["moderno", "Moderno", "Direto e limpo"], ["elegante", "Elegante", "Cafés e casas finas"], ["divertido", "Divertido", "Lanches e doces"]] as const).map(([k, t, d]) => (
                    <button key={k} type="button" role="radio" aria-checked={f.menu_style === k} onClick={() => set({ menu_style: k })} className={`min-w-0 rounded-2xl p-3 text-left ring-1 ${f.menu_style === k ? "ring-2 ring-ink" : "ring-black/10"}`}>
                      <span data-estilo={k} className="block"><span className="block truncate font-display text-[19px] font-bold">{t}</span></span>
                      <span className="mt-0.5 block text-[12.5px] leading-snug text-black/60">{d}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="label">Mesa embaixo do prato em 3D</legend>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="radiogroup" aria-label="Mesa embaixo do prato em 3D">
                  {SUPERFICIES.map((s) => (
                    <button key={s.id} type="button" role="radio" aria-checked={f.surface === s.id} onClick={() => set({ surface: s.id })} className={`overflow-hidden rounded-2xl text-left ring-1 ${f.surface === s.id ? "ring-2 ring-ink" : "ring-black/10"}`}>
                      <span className="block h-14 bg-[#efe6d9] bg-cover" style={s.id === "lisa" ? undefined : { backgroundImage: `url(${mesaImg(s.id)})` }} />
                      <span className="block px-2.5 py-2 text-[13px] font-semibold leading-tight">{s.nome}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[13px] text-black/60">Aparece quando o cliente gira o prato na tela. Na câmera, a mesa é a dele.</p>
              </fieldset>
            </section>

            <section className="card space-y-4 p-5" aria-label="Tema do seu painel">
              <div>
                <h2 className="text-[18px] font-extrabold">Tema do seu painel</h2>
                <p className="mt-1 text-[14px] text-black/60">Só você e a sua equipe veem. Vale para este aparelho e muda na hora, sem precisar salvar.</p>
              </div>
              <TemaCartoes />
            </section>
          </div>

          <div className="hidden lg:block"><div className="sticky top-6">{largo && <Previa slug={r.slug} f={f} />}</div></div>
        </div>

        <div className="no-print fixed inset-x-0 bottom-[calc(58px+env(safe-area-inset-bottom))] z-20 border-t border-line bg-white/95 px-4 py-3 backdrop-blur md:bottom-0 md:left-[264px]">
          <div className="mx-auto flex max-w-6xl items-center gap-3 md:px-4">
            <button className="btn-primary h-12 shrink-0 whitespace-nowrap px-6 text-[15px]" disabled={busy || !dirty || !!envio}>{busy ? "Salvando..." : "Salvar alterações"}</button>
            <button type="button" onClick={() => setVer(true)} className="btn-ghost h-12 shrink-0 px-4 text-[15px] lg:hidden"><Icon name="eye" size={18} /> Ver como fica</button>
            {msg ? <span role={msg.ok ? "status" : "alert"} className={`min-w-0 text-[14px] font-semibold ${msg.ok ? "text-leaf" : "text-red-700"}`}>{msg.text}</span> : dirty ? <span className="hidden text-[14px] text-black/60 sm:block">Você tem alterações não salvas.</span> : null}
          </div>
        </div>
      </form>
      {ver && <Dialog label="Como o cliente vai ver" onClose={() => setVer(false)}><div className="flex items-center justify-between px-5 py-3"><b className="text-[17px]">Como o cliente vai ver</b><button type="button" onClick={() => setVer(false)} className="btn-ghost h-11 px-4">Fechar</button></div><div className="h-[74dvh]"><Quadro slug={r.slug} f={f} /></div></Dialog>}
    </>
  );
}

function Cor({ id, label, text, value, onChange, vazio = false }: { id: string; label: string; text: string; value: string; onChange: (v: string) => void; vazio?: boolean }) {
  const [txt, setTxt] = useState(value);
  useEffect(() => setTxt(value), [value]);
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="flex gap-2">
        <input type="color" aria-label={`Escolher: ${label.toLowerCase()}`} className="h-[46px] w-14 shrink-0 cursor-pointer rounded-xl border border-black/15 bg-white p-1" value={value || "#ffffff"} onChange={(e) => onChange(e.target.value)} />
        <input id={id} className="input" value={txt} maxLength={7} placeholder={vazio ? "Sem segunda cor" : ""} onChange={(e) => { const v = e.target.value.trim(); setTxt(v); if (/^#[0-9a-f]{6}$/i.test(v)) onChange(v.toLowerCase()); else if (!v && vazio) onChange(""); }} onBlur={() => setTxt(value)} />
      </div>
      <p className="mt-1.5 text-[13px] text-black/60">{text}</p>
    </div>
  );
}
function Escolha({ label, value, onChange, opts }: { label: string; value: string; onChange: (v: string) => void; opts: [string, string, string][] }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={label}>
        {opts.map(([k, t, d]) => <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)} className={`min-w-0 rounded-2xl p-3 text-left ring-1 ${value === k ? "ring-2 ring-ink" : "ring-black/10"}`}><b className="block truncate text-[14.5px]">{t}</b><span className="block text-[12.5px] leading-snug text-black/60">{d}</span></button>)}
      </div>
    </fieldset>
  );
}

/** Desenho pequeno de cada interface, com a cor, o fundo e a capa da casa. */
function Mini({ id, f }: { id: InterfaceId; f: F }) {
  const c = readable(f.primary_color), dark = f.menu_theme === "escuro", c2 = f.brand2 || `color-mix(in srgb, ${c} 55%, white)`;
  const pg = id === "marca" ? `color-mix(in srgb, ${c} ${dark ? 14 : 8}%, ${dark ? "#101216" : "#fff"})` : dark ? "#15171b" : "#fff";
  const tinta = dark ? "#ffffffb0" : "#17203390", foto = dark ? "#3a3f49" : "#d9d3ca", capa = f.cover_url ? `url("${f.cover_url}") center/cover` : `linear-gradient(135deg, ${c}, ${foto})`;
  const B = ({ w, h = 4, x = tinta }: { w: string; h?: number; x?: string }) => <i className="block rounded-full" style={{ width: w, height: h, background: x }} />;
  const linha = (k: number) => <span key={k} className="flex items-center gap-2 py-1"><span className="flex-1 space-y-1"><B w="70%" /><B w="35%" x={c} /></span><i className="h-5 w-5 rounded-md" style={{ background: foto }} /></span>;
  const logo = <i className="block h-6 w-6 rounded-lg bg-[#ffffff] bg-cover shadow" style={f.logo_url ? { backgroundImage: `url("${f.logo_url}")` } : { background: id === "marca" ? "#fff" : c }} />;
  return (
    <span aria-hidden className="relative block h-[132px] overflow-hidden" style={{ background: pg }}>
      {id === "marca" && <><span className="flex flex-col items-center gap-1.5 pb-2 pt-3" style={{ background: c, borderBottom: `3px solid ${c2}` }}>{logo}<B w="46%" x="#fff" /></span><span className="mx-3 mt-2 block rounded-lg px-2 py-1" style={{ background: dark ? "#24272e" : "#fff" }}>{[1, 2].map(linha)}</span></>}
      {id === "vitrine" && <><span className="flex h-[58px] items-end gap-1.5 p-2" style={{ background: `linear-gradient(transparent, #000000b0), ${capa}` }}>{logo}<B w="50%" h={5} x="#fff" /></span><span className="block p-2.5"><i className="mb-1.5 block h-9 rounded-lg" style={{ background: foto }} /><B w="60%" /></span></>}
      {id === "grade" && <><i className="block h-7" style={{ background: capa }} /><span className="grid grid-cols-2 gap-2 p-2.5">{[1, 2, 3, 4].map((k) => <span key={k} className="space-y-1"><i className="block h-7 rounded-md" style={{ background: foto }} /><B w="60%" x={k % 2 ? tinta : c} /></span>)}</span></>}
      {id === "vidro" && <><i className="absolute -inset-3 blur-[6px]" style={{ background: capa }} /><span className="relative mx-3 mt-4 flex items-center gap-2 rounded-lg p-2" style={{ background: dark ? "#14171dbf" : "#ffffffbf" }}>{logo}<B w="45%" /></span><span className="relative mx-3 mt-2 block rounded-lg px-2 py-1" style={{ background: dark ? "#14171dbf" : "#ffffffbf" }}>{[1, 2].map(linha)}</span></>}
      {id === "revista" && <span className="flex flex-col items-center px-3 pt-3">{logo}<span className="mt-1.5 font-serif text-[15px] font-bold leading-none" style={{ color: dark ? "#fff" : "#172033" }}>Menu</span><span className="mt-2 w-full">{[1, 2].map((k) => <span key={k} className="flex items-center gap-2 border-t py-1.5" style={{ borderColor: dark ? "#ffffff20" : "#17203320" }}><i className="h-5 w-5 rounded-full" style={{ background: foto }} /><span className="flex-1 space-y-1"><B w="65%" /><B w="30%" x={c} /></span></span>)}</span></span>}
      {id === "classico" && <><i className="block h-9" style={{ background: capa }} /><span className="mx-2.5 -mt-3 flex items-center gap-2 rounded-lg p-1.5 shadow" style={{ background: dark ? "#24272e" : "#fff" }}>{logo}<B w="45%" /></span><span className="block px-3 pt-1.5">{[1, 2].map(linha)}</span></>}
    </span>
  );
}

/** O cardápio de verdade, com o que ainda não foi salvo por cima. */
function Quadro({ slug, f }: { slug: string; f: F }) {
  const ref = useRef<HTMLIFrameElement>(null), atual = useRef(f);
  atual.current = f;
  const manda = () => ref.current?.contentWindow?.postMessage({ aparencia: atual.current }, window.location.origin);
  useEffect(() => {
    const g = (e: MessageEvent) => { if (e.origin === window.location.origin && e.source === ref.current?.contentWindow && e.data?.cardapioPronto) manda(); };
    window.addEventListener("message", g);
    return () => window.removeEventListener("message", g);
  }, []);
  const chave = useMemo(() => JSON.stringify(f), [f]);
  useEffect(() => { const t = setTimeout(manda, 120); return () => clearTimeout(t); }, [chave]);
  return <iframe ref={ref} src={`/r/${slug}?ver=painel`} title="Prévia do cardápio" className="h-full w-full border-0 bg-white" />;
}
function Previa({ slug, f }: { slug: string; f: F }) {
  return (
    <>
      <div className="mx-auto w-[304px] rounded-[44px] bg-[#0b0e14] p-2.5 shadow-2xl">
        <div className="relative h-[590px] overflow-hidden rounded-[35px] bg-white"><div className="absolute left-0 top-0 origin-top-left" style={{ width: 390, height: 810, transform: "scale(.7285)" }}><Quadro slug={slug} f={f} /></div></div>
      </div>
      <p className="mt-3 text-center text-[13.5px] text-black/60">Prévia de verdade: pode rolar e tocar nos pratos.</p>
    </>
  );
}
