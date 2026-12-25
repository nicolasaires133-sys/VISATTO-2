"use client";
// Visualizador 3D + "ver na mesa" (realidade aumentada) usando o <model-viewer> do Google.
// - Android: WebXR no Chrome (dentro do navegador) ou Google Scene Viewer
// - iPhone/iPad: câmera própria pelo Variant Launch (App Clip), se houver a chave; senão AR Quick Look com USDZ
// - ar-scale="fixed": o prato aparece no TAMANHO REAL e o cliente não consegue aumentar/diminuir
// - ar-placement="floor": apoia em superfícies horizontais (a mesa)
import { useEffect, useRef, useState } from "react";
import { formatDims } from "@/lib/client";
import Icon from "@/components/Icon";
import { isIOS, prepareIosXr, type IosXr } from "@/lib/iosAr";
import { readable } from "@/lib/color";
import { liteGlb } from "@/lib/demoModels";
import { isHot } from "@/lib/quente";
import { brl } from "@/lib/format";
import { SUPERFICIES, type Superficie } from "@/lib/superficie";
import type { Pino } from "@/lib/pinos";

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": any;
    }
  }
}

export type DishModel = { glb: string; usdz?: string; dims?: { w: number; d: number; h: number } | null; pins?: Pino[] };

function inAppBrowser() {
  if (typeof navigator === "undefined") return false;
  return /Instagram|FBAN|FBAV|FB_IAB|Line\/|MicroMessenger|TikTok|musical_ly|Snapchat|Twitter/i.test(navigator.userAgent);
}
function isMobile() {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
}

// acabamento da cena (vapor, nitidez, pouso na mesa): entra junto com o visualizador, só quando há 3D na tela
type Cena = typeof import("@/lib/cena3d");
let cena: Cena | null = null;
export const cena3d = () => cena;
export const LUZ = "/luz/estudio-2.hdr";

let loader: Promise<unknown> | null = null;
export function loadModelViewer() {
  // no iPhone, o SDK do Variant Launch precisa entrar antes do model-viewer (ele vê a câmera na hora em que carrega)
  if (!loader) loader = prepareIosXr().then(() => Promise.all([import("@google/model-viewer"), import("@/lib/cena3d").then((c) => (cena = c)).catch(() => null)])).then(([m]) => {
    // abre os arquivos leves (geometria comprimida); o decodificador fica no nosso próprio site
    (m.ModelViewerElement as any).meshoptDecoderLocation = "/luz/meshopt-1.js";
    return m;
  }).catch((e) => ((loader = null), Promise.reject(e)));
  return loader;
}

/**
 * A versão leve serve para ver na tela, para a câmera dentro do Chrome (WebXR) e para o iPhone (que usa o .usdz).
 * Só o Scene Viewer, usado em Android sem WebXR, precisa do arquivo completo.
 */
async function canUseLite() {
  if (!/Android/i.test(navigator.userAgent)) return true;
  try {
    return Boolean(await (navigator as any).xr?.isSessionSupported("immersive-ar"));
  } catch {
    return false;
  }
}

/** Um prato que dá para trazer para a mesa sem sair da câmera. */
export type ArDish = { id: string; name: string; price_cents?: number; glb: string; image?: string; canAdd?: boolean };
const AR_TEXT = {
  searching: "Procurando a mesa...", hint: "Aponte para a mesa e mova o celular devagar", drag: "Arraste para mudar de lugar", add: "Adicionar", added: "No pedido", others: "Ver outro prato aqui", loading: "Trazendo o prato...", top: "De cima", side: "De lado", close: "De perto", inside: "Toque para ver o que tem no prato",
  load3d: "Carregando 3D...", spin: "Gire com o dedo", see: "Ver na minha mesa, em tamanho real", fail: "Não foi possível carregar o 3D deste prato.", how: "Como ver o prato na mesa", open: "Abrir a câmera", later: "Agora não",
  qr1: "Aponte a câmera do celular para o QR e toque em", qr2: "Ver na minha mesa", qr3: "o prato aparece em cima da sua mesa, no tamanho real.",
  inApp: "Para ver o prato na sua mesa, abra este cardápio no navegador do celular (toque nos três pontinhos e em “Abrir no navegador”).",
  other: "Para ver o prato na sua mesa, abra esta página no Safari (iPhone) ou no Chrome (Android). Aqui dá para girar o prato com o dedo.",
  noCam: "Não foi possível abrir a câmera. Confira se o navegador tem permissão para usar a câmera.",
};
const AR_PASSOS = {
  clip: ["Vai aparecer um cartão da Apple embaixo da tela. Toque em Abrir (não instala nada).", "Aponte a câmera para a mesa e mova o celular devagar enquanto as bolinhas giram.", "O prato aparece pronto, no tamanho real, em cima da mesa. Arraste com o dedo para mudar de lugar."],
  ios: ["Antes de abrir, aponte o celular para o lugar da mesa onde o prato vai ficar.", "Mova o celular devagar enquanto o iPhone reconhece a mesa. O prato aparece quando ela for encontrada.", "Ficou no lugar errado? Arraste o prato com um dedo. Com dois dedos, você gira. O tamanho é o real."],
  geral: ["Aponte a câmera para a mesa, em um lugar livre e bem iluminado.", "Mova o celular devagar enquanto as bolinhas giram: o prato aparece pronto, no tamanho real, quando a mesa for encontrada.", "Arraste para mudar de lugar e gire com dois dedos. O tamanho é o real."],
};
type Idioma = "pt" | "en" | "es";
const AR_LANG: Record<Exclude<Idioma, "pt">, { t: Partial<typeof AR_TEXT>; p: typeof AR_PASSOS }> = {
  en: {
    t: { load3d: "Loading 3D...", spin: "Drag to spin", see: "See it on my table, real size", fail: "This dish's 3D couldn't be loaded.", how: "How to see the dish on your table", open: "Open the camera", later: "Not now", qr1: "Point your phone camera at the QR and tap", qr2: "See it on my table", qr3: "the dish shows up on your table, in real size.", inApp: "To see the dish on your table, open this menu in your phone's browser (tap the three dots, then “Open in browser”).", other: "To see the dish on your table, open this page in Safari (iPhone) or Chrome (Android). Here you can spin it with your finger.", noCam: "The camera couldn't be opened. Check that the browser is allowed to use it." },
    p: {
      clip: ["An Apple card appears at the bottom of the screen. Tap Open (nothing is installed).", "Point the camera at the table and move the phone slowly while the dots spin.", "The dish appears on the table, in real size. Drag it with your finger to move it."],
      ios: ["Before opening, point the phone at the spot on the table where the dish will go.", "Move the phone slowly while the iPhone finds the table. The dish appears once it's found.", "Wrong spot? Drag the dish with one finger. Use two to turn it. The size is real."],
      geral: ["Point the camera at a clear, well-lit spot on the table.", "Move the phone slowly while the dots spin: the dish appears in real size once the table is found.", "Drag to move it and turn it with two fingers. The size is real."],
    },
  },
  es: {
    t: { load3d: "Cargando 3D...", spin: "Gira con el dedo", see: "Ver en mi mesa, en tamaño real", fail: "No se pudo cargar el 3D de este plato.", how: "Cómo ver el plato en la mesa", open: "Abrir la cámara", later: "Ahora no", qr1: "Apunta la cámara del celular al QR y toca", qr2: "Ver en mi mesa", qr3: "el plato aparece sobre tu mesa, en tamaño real.", inApp: "Para ver el plato en tu mesa, abre este menú en el navegador del celular (toca los tres puntos y “Abrir en el navegador”).", other: "Para ver el plato en tu mesa, abre esta página en Safari (iPhone) o Chrome (Android). Aquí puedes girarlo con el dedo.", noCam: "No se pudo abrir la cámara. Revisa si el navegador tiene permiso para usarla." },
    p: {
      clip: ["Aparece una tarjeta de Apple abajo. Toca Abrir (no instala nada).", "Apunta la cámara a la mesa y mueve el celular despacio mientras giran los puntos.", "El plato aparece sobre la mesa, en tamaño real. Arrástralo con el dedo para moverlo."],
      ios: ["Antes de abrir, apunta el celular al lugar de la mesa donde irá el plato.", "Mueve el celular despacio mientras el iPhone reconoce la mesa. El plato aparece cuando la encuentra.", "¿Quedó en otro lugar? Arrástralo con un dedo. Con dos, lo giras. El tamaño es real."],
      geral: ["Apunta la cámara a un lugar libre y bien iluminado de la mesa.", "Mueve el celular despacio mientras giran los puntos: el plato aparece en tamaño real cuando encuentra la mesa.", "Arrastra para moverlo y gíralo con dos dedos. El tamaño es real."],
    },
  },
};

export default function DishViewer({
  model,
  poster,
  alt,
  color = "#E4572E",
  height = 300,
  onEvent,
  showArButton = true,
  hideDims = false,
  hideHint = false,
  background,
  dark = false,
  orbit = "25deg 62deg 94%",
  arTitle,
  arSubtitle,
  arAction,
  onArAction,
  quickOpen = false,
  autoOpen = false,
  hot,
  arItems,
  arId,
  onArAdd,
  onArExit,
  arText,
  lang = "pt",
  surface = "lisa",
}: {
  model: DishModel;
  poster?: string;
  alt: string;
  color?: string;
  height?: number | string;
  onEvent?: (type: "view3d" | "ar") => void;
  showArButton?: boolean;
  hideDims?: boolean;
  hideHint?: boolean;
  /** fundo do palco do 3D (padrão: porcelana clara) */
  background?: string;
  /** textos de carregamento claros, para fundo escuro */
  dark?: boolean;
  /** enquadramento inicial da câmera */
  orbit?: string;
  /** faixa embaixo da câmera do iPhone: nome, preço e um botão (ex.: "Adicionar ao pedido") */
  arTitle?: string;
  arSubtitle?: string;
  arAction?: string;
  onArAction?: () => void;
  /** o botão abre a câmera direto, sem a janela de dicas */
  quickOpen?: boolean;
  /** prato quente: sai vapor (se não disser, decide pelo nome) */
  hot?: boolean;
  /** dentro da câmera: outros pratos para trocar sem sair, e o que fazer ao adicionar ou ao voltar */
  arItems?: ArDish[];
  arId?: string;
  onArAdd?: (id: string) => void;
  onArExit?: (id: string) => void;
  /** textos da câmera no idioma do cliente */
  arText?: Partial<typeof AR_TEXT>;
  lang?: Idioma;
  /** mesa que aparece embaixo do prato na tela */
  surface?: Superficie;
  /** tenta abrir a câmera sozinho assim que o prato carrega (página do App Clip) */
  autoOpen?: boolean;
}) {
  color = readable(color);
  const ref = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const [src, setSrc] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [progress, setProgress] = useState(0);
  const [canAR, setCanAR] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const [arMsg, setArMsg] = useState("");
  const [tips, setTips] = useState(false);
  const [touched, setTouched] = useState(false);
  // primeiro o convite para girar; depois, os botões de ângulo no mesmo lugar
  const [angles, setAngles] = useState(false);
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => setAngles(true), 3200);
    return () => clearTimeout(t);
  }, [loaded]);
  const [qr, setQr] = useState("");
  // câmera aberta (WebXR): enquanto procura a mesa, o prato fica escondido e aparece um círculo de bolinhas
  const [arSearching, setArSearching] = useState(false);
  const [iosXr, setIosXr] = useState<IosXr | null>(null);
  const txt = { ...AR_TEXT, ...(lang === "pt" ? {} : AR_LANG[lang].t), ...arText };
  const passos = lang === "pt" ? AR_PASSOS : AR_LANG[lang].p;
  const txtRef = useRef(txt);
  txtRef.current = txt;
  // dentro da câmera: qual prato está na mesa e o que já foi para o pedido
  const [arOn, setArOn] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [onTable, setOnTable] = useState(arId ?? "");
  const [arAdded, setArAdded] = useState<string[]>([]);
  const onTableRef = useRef(onTable);
  onTableRef.current = onTable;
  const onArExitRef = useRef(onArExit);
  onArExitRef.current = onArExit;
  // ingredientes marcados no prato: o ponto tocado mostra o nome e a câmera chega perto
  const [pin, setPin] = useState(-1);
  const pins = model.pins ?? [];
  function focus(i: number) {
    const el = ref.current, p = pins[i];
    if (!el || !p) return;
    if (pin === i) { setPin(-1); el.cameraOrbit = orbit; return; }
    setPin(i);
    setTouched(true);
    el.autoRotate = false;
    const flat = Math.hypot(p.p[0], p.p[2]) < 0.012, a = flat ? Math.atan2(p.n[0], p.n[2]) : Math.atan2(p.p[0], p.p[2]);
    el.cameraOrbit = `${Math.round((a * 180) / Math.PI)}deg ${p.n[1] > 0.6 ? 48 : 64}deg 82%`;
  }
  const current = arItems?.find((x) => x.id === onTable);
  const heat = (id: string, name: string) => (id === (arId ?? "") && hot !== undefined ? hot : isHot(name));
  const heatRef = useRef(false);
  heatRef.current = heat(onTable, current?.name ?? arTitle ?? alt);
  const autoTried = useRef(false);
  const logged = useRef(false);
  const onArActionRef = useRef(onArAction);
  onArActionRef.current = onArAction;

  useEffect(() => {
    let alive = true;
    const lite = liteGlb(model.glb);
    if (lite === model.glb) setSrc(model.glb);
    else canUseLite().then((ok) => alive && setSrc(ok ? lite : model.glb));
    return () => { alive = false; };
  }, [model.glb]);

  useEffect(() => {
    let alive = true;
    prepareIosXr().then((r) => alive && setIosXr(r));
    loadModelViewer()
      .then(() => alive && setReady(true))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !ready) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const onLoad = () => {
      setLoaded(true);
      setCanAR(Boolean(el.canActivateAR));
      playOnce(el);
      setSwapping(false);
      cena?.finish(el, { hot: heatRef.current, dark });
      cena?.mesa(el, surface);
      // o modo de AR é escolhido de forma assíncrona; confere de novo em seguida
      for (const ms of [300, 1000, 2500]) timers.push(setTimeout(() => setCanAR(Boolean(el.canActivateAR)), ms));
      if (!logged.current) {
        logged.current = true;
        onEvent?.("view3d");
      }
    };
    const onProgress = (e: any) => setProgress(Math.round((e.detail?.totalProgress ?? 0) * 100));
    // se o arquivo leve não abrir neste celular, tenta o completo antes de desistir
    const onError = () => (el.src && el.src !== model.glb ? setSrc(model.glb) : setFailed(true));
    // Esconde o prato (transparente) até ele pousar na mesa; o carregamento de bolinhas fica na tela nesse tempo.
    // Sem isso, o prato fica "voando" e apagado na frente da câmera enquanto o celular procura a superfície.
    const fades: ReturnType<typeof setTimeout>[] = [];
    const setAlpha = (k: number) => {
      for (const m of el.model?.materials ?? []) {
        const pbr = m.pbrMetallicRoughness;
        if (!m.__orig) m.__orig = { f: [...pbr.baseColorFactor], mode: m.getAlphaMode?.() ?? "OPAQUE" };
        const f = m.__orig.f;
        if (k >= 1) {
          pbr.setBaseColorFactor(f);
          m.setAlphaMode?.(m.__orig.mode);
          delete m.__orig;
        } else {
          m.setAlphaMode?.("BLEND");
          pbr.setBaseColorFactor([f[0], f[1], f[2], f[3] * k]);
        }
      }
    };
    // Mostra o prato inteiro de uma vez (tamanho real, sem ficar apagado), só depois que ele assentou na mesa.
    const reveal = (delay: number) => {
      fades.forEach(clearTimeout);
      fades.length = 0;
      fades.push(setTimeout(() => { setAlpha(1); setArSearching(false); setPlaced(true); cena?.land(el); }, delay));
    };
    const onAr = (e: any) => {
      const s = e.detail?.status;
      if (s === "failed") {
        setArSearching(false);
        setAlpha(1);
        setArMsg(txtRef.current.noCam);
      }
      if (s === "session-started") {
        setArMsg("");
        setArOn(true);
        setPlaced(false);
        setPin(-1);
        cena?.semMesa(el, true);
        try {
          setAlpha(0);
          setArSearching(true);
        } catch {
          setArSearching(false);
        }
      }
      if (s === "object-placed") {
        try { reveal(400); } catch { setArSearching(false); }
        // modelos com animação (ex.: o açaí enchendo o copo) tocam de novo quando o prato pousa na mesa
        setTimeout(() => playOnce(el), 420);
      }
      if (s === "not-presenting") {
        setArSearching(false);
        setArOn(false);
        setPlaced(false);
        cena?.semMesa(el, false);
        fades.forEach(clearTimeout);
        try { setAlpha(1); } catch {}
        onArExitRef.current?.(onTableRef.current);
      }
    };
    el.addEventListener("load", onLoad);
    el.addEventListener("progress", onProgress);
    el.addEventListener("error", onError);
    el.addEventListener("ar-status", onAr);
    const onCam = (e: any) => e.detail?.source === "user-interaction" && setTouched(true);
    el.addEventListener("camera-change", onCam);
    const onQL = () => onArActionRef.current?.();
    el.addEventListener("quick-look-button-tapped", onQL);
    if (el.loaded) onLoad();
    const still = heatRef.current ? cena?.keepMoving(el) : undefined;
    return () => {
      still?.();
      timers.forEach(clearTimeout);
      fades.forEach(clearTimeout);
      el.removeEventListener("load", onLoad);
      el.removeEventListener("progress", onProgress);
      el.removeEventListener("error", onError);
      el.removeEventListener("ar-status", onAr);
      el.removeEventListener("camera-change", onCam);
      el.removeEventListener("quick-look-button-tapped", onQL);
    };
  }, [ready, onEvent, src, model.glb, dark, surface]);

  // iPhone no Safari: abre o App Clip do Variant Launch numa página só do prato, com a câmera própria
  const launchIos = iosXr?.status === "launch-required" && Boolean(iosXr.getLaunchUrl);
  function openAR() {
    const el = ref.current;
    if (launchIos && !model.glb.startsWith("blob:")) {
      setTips(false);
      onEvent?.("ar");
      const q = new URLSearchParams({ glb: model.glb, n: (arTitle || alt).slice(0, 80) });
      if (model.usdz) q.set("usdz", model.usdz);
      if (model.dims) q.set("d", `${model.dims.w},${model.dims.d},${model.dims.h}`);
      const target = `${window.location.origin}/ar?${q.toString()}`;
      try {
        window.location.href = iosXr!.getLaunchUrl!(target);
        return;
      } catch {}
    }
    if (!el?.canActivateAR) return;
    setTips(false);
    onEvent?.("ar");
    try {
      const r = el.activateAR();
      if (r && typeof r.catch === "function") r.catch(() => setArMsg(txt.noCam));
    } catch {
      setArMsg(txt.noCam);
    }
  }

  /** troca o prato que está na mesa, com a câmera aberta */
  function swap(d: ArDish) {
    if (d.id === onTable || swapping) return;
    setSwapping(true);
    setOnTable(d.id);
    canUseLite().then((ok) => setSrc(ok ? liteGlb(d.glb) : d.glb));
  }
  /** enquadramentos prontos, para olhar o prato por cima, de lado e de perto */
  function look(orbit: string) {
    const el = ref.current;
    if (!el) return;
    setTouched(true);
    el.autoRotate = false;
    setPin(-1);
    el.cameraOrbit = orbit;
  }

  const dims = formatDims(model.dims);
  // modelo montado no celular (meio a meio, pedido inteiro) não passa pelo App Clip: usa a câmera do próprio iPhone
  const arOk = Boolean(canAR) || (launchIos && loaded && !model.glb.startsWith("blob:"));
  const askAR = () => (quickOpen ? openAR() : setTips(true));

  // página do App Clip: tenta abrir a câmera sozinho (se o navegador pedir um toque, o botão continua lá)
  useEffect(() => {
    if (!autoOpen || autoTried.current || !loaded || !canAR || launchIos) return;
    autoTried.current = true;
    const el = ref.current;
    try {
      const r = el?.activateAR?.();
      if (r && typeof r.catch === "function") r.catch(() => {});
    } catch {}
  }, [autoOpen, loaded, canAR, launchIos]);

  // no computador: um QR para abrir esta mesma página no celular e ver o prato na mesa
  useEffect(() => {
    if (!showArButton || isMobile()) return;
    let alive = true;
    import("qrcode")
      .then((Q) => Q.toDataURL(window.location.href, { margin: 1, width: 280 }))
      .then((u) => alive && setQr(u))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [showArButton]);
  const inApp = inAppBrowser();
  const mobile = isMobile();
  const ios = isIOS();
  // No iPhone a câmera é a do próprio iOS (Quick Look). Dá para pôr uma faixa com o nome, o preço e um botão.
  const iosSrc = model.usdz
    ? arTitle
      ? `${model.usdz}#${new URLSearchParams({
          checkoutTitle: arTitle.slice(0, 60),
          checkoutSubtitle: (arSubtitle || "").slice(0, 60),
          ...(arAction ? { callToAction: arAction.slice(0, 30) } : {}),
        }).toString().replace(/\+/g, "%20")}`
      : model.usdz
    : undefined;

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl" style={{ height, background: background ?? (SUPERFICIES.find((s) => s.id === surface)?.fundo || "radial-gradient(90% 60% at 50% 30%, #fbf6ee 0%, #efe6d9 46%, #cdbfac 100%)") }}>
        {ready && src && !failed && (
          <model-viewer
            ref={ref}
            src={src}
            ios-src={iosSrc}
            alt={alt}
            ar={true}
            ar-modes={model.glb.startsWith("blob:") ? "webxr quick-look" : "webxr scene-viewer quick-look"}
            ar-scale="fixed"
            ar-placement="floor"
            xr-environment={true}
            camera-controls={true}
            touch-action="pan-y"
            interaction-prompt="none"
            auto-rotate={true}
            auto-rotate-delay="1500"
            rotation-per-second="18deg"
            camera-orbit={orbit}
            min-camera-orbit="auto 0deg auto"
            max-camera-orbit="auto 88deg auto"
            shadow-intensity="1"
            shadow-softness="0.9"
            environment-image={LUZ}
            exposure="1.04"
            loading="eager"
            reveal="auto"
            style={{ width: "100%", height: "100%", background: "transparent", ["--poster-color" as any]: "transparent" }}
          >
            <div slot="progress-bar" />
            <div slot="ar-button" style={{ display: "none" }} />
            {loaded && !arOn && onTable === (arId ?? "") && pins.map((p, i) => (
              <button key={i} type="button" slot={`hotspot-${i}`} data-position={p.p.join(" ")} data-normal={p.n.join(" ")} data-visibility-attribute="visivel" className="pino" data-on={pin === i || undefined} aria-label={p.t} aria-pressed={pin === i} onClick={() => focus(i)}>
                <span>{p.t}</span>
              </button>
            ))}
            {arSearching && (
              <div className="ar-searching" role="status" aria-live="polite">
                <span className="ar-dots" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, i) => (
                    <i key={i} style={{ transform: `rotate(${i * 36}deg) translateY(-26px)`, animationDelay: `${(i - 10) * 0.1}s` }} />
                  ))}
                </span>
                <p className="ar-searching-t">{txt.searching}</p>
                <p className="ar-searching-s">{txt.hint}</p>
              </div>
            )}
            {arOn && placed && (
              <div className="ar-bar interactive">
                <p className="ar-drag" role="status">{swapping ? txt.loading : txt.drag}</p>
                {arItems && arItems.length > 1 && (
                  <div className="ar-strip" role="group" aria-label={txt.others}>
                    {arItems.map((d) => (
                      <button key={d.id} type="button" aria-pressed={d.id === onTable} aria-label={d.name} onClick={() => swap(d)}>
                        {d.image ? <img src={d.image} alt="" /> : <Icon name="cube" size={22} />}
                      </button>
                    ))}
                  </div>
                )}
                <div className="ar-card">
                  <span className="ar-card-t"><b>{current?.name ?? arTitle ?? alt}</b>{(current?.price_cents || arSubtitle) && <span>{current?.price_cents ? brl(current.price_cents) : arSubtitle}</span>}</span>
                  {current?.canAdd && onArAdd && (
                    arAdded.includes(onTable)
                      ? <span className="ar-ok"><Icon name="check" size={17} stroke={2.6} /> {txt.added}</span>
                      : <button type="button" className="ar-add" style={{ background: color }} onClick={() => { onArAdd(onTable); setArAdded((a) => [...a, onTable]); navigator.vibrate?.(10); }}>{txt.add}</button>
                  )}
                </div>
              </div>
            )}
          </model-viewer>
        )}
        {/* a foto ocupa o palco inteiro e some devagar quando o 3D fica pronto */}
        {poster && !arOn && <img src={poster} alt="" aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${loaded ? "opacity-0" : "opacity-100"}`} />}
        {!loaded && !failed && (
          <div className={`pointer-events-none absolute inset-x-0 bottom-3 mx-auto w-44 ${poster ? "rounded-full bg-[rgba(255,255,255,0.92)] px-4 pb-1.5 pt-2.5" : ""}`}>
            <div className={`h-1.5 overflow-hidden rounded-full ${dark ? "bg-white/15" : "bg-black/10"}`}>
              <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(8, progress)}%`, background: color }} />
            </div>
            <p className={`mt-1 text-center fs-12 font-semibold ${dark ? "text-white/70" : "text-[#4a5263]"}`}>{txt.load3d}</p>
          </div>
        )}
        {failed && (
          <div className={`absolute inset-0 grid place-items-center p-6 text-center text-sm font-semibold ${poster ? "bg-black/45 text-white" : "text-black/55"}`}>
            {txt.fail}
          </div>
        )}
        {loaded && !touched && !angles && !dark && !hideHint && (
          <span className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 fs-12 font-semibold" style={{ background: "rgb(255 255 255 / 0.92)", color: "#3d4659" }}>
            <Icon name="rotate" size={14} />
            {txt.spin}
          </span>
        )}
        {loaded && !dark && !hideHint && (touched || angles) && (
          <div className="animate-fade absolute bottom-2.5 left-1/2 flex -translate-x-1/2 rounded-full p-1 shadow-sm" style={{ background: "rgb(255 255 255 / 0.92)", color: "#172033" }}>
            {([["top", "0deg 4deg 100%"], ["side", "20deg 84deg 96%"], ["close", "35deg 58deg 62%"]] as const).map(([k, o]) => (
              <button key={k} type="button" onClick={() => look(o)} className="min-h-9 whitespace-nowrap rounded-full px-3 fs-12.5 font-semibold active:opacity-60">{txt[k]}</button>
            ))}
          </div>
        )}
      </div>

      {!failed && pins.length > 0 && !dark && (
        <div className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto" role="group" aria-label={txt.inside}>
          {pins.map((p, i) => (
            <button key={i} type="button" aria-pressed={pin === i} disabled={!loaded} onClick={() => focus(i)} className={`min-h-9 shrink-0 rounded-full px-3 fs-13 font-semibold transition-colors ${pin === i ? "bg-ink text-white" : "bg-black/[0.06] text-black/75"}`}>{p.t}</button>
          ))}
        </div>
      )}

      {dims && !hideDims && <p className="mt-2 text-center fs-13 text-black/60">Tamanho real: {dims}</p>}

      {/* no celular o botão já ocupa o lugar dele enquanto o 3D carrega: o texto embaixo não pula */}
      {showArButton && !loaded && !failed && mobile && !inApp && (
        <div className="mt-3"><span className="btn h-[52px] w-full fs-16 text-white opacity-45" style={{ background: "#172033" }} aria-hidden><Icon name="scan" size={20} stroke={2} />{txt.see}</span></div>
      )}
      {showArButton && loaded && (
        <div className="mt-3">
          {arOk ? (
            <button type="button" onClick={askAR} className="btn h-[52px] w-full fs-16 text-white" style={{ background: "#172033" }}>
              <Icon name="scan" size={20} stroke={2} />
              {txt.see}
            </button>
          ) : inApp ? (
            <p className="rounded-xl bg-amber-50 p-3 text-center text-sm text-amber-900">
              {txt.inApp}
            </p>
          ) : mobile ? (
            <p className="rounded-xl bg-black/5 p-3 text-center text-sm text-black/60">
              {txt.other}
            </p>
          ) : model.glb.startsWith("blob:") ? null : (
            <div className="flex items-center gap-4 rounded-xl bg-black/5 p-3 text-sm text-black/65">
              {qr && <img src={qr} alt="QR code para abrir no celular" className="h-24 w-24 shrink-0 rounded-lg bg-white p-1" />}
              <p>{txt.qr1} <b>{txt.qr2}</b>: {txt.qr3}</p>
            </div>
          )}
          {arMsg && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{arMsg}</p>}
        </div>
      )}

      {tips && (
        <div className="fixed inset-0 z-[60] grid place-items-end bg-black/50 sm:place-items-center" onClick={() => setTips(false)}>
          <div onClick={(e) => e.stopPropagation()} className="animate-pop w-full max-w-md rounded-t-3xl bg-white p-6 sm:rounded-3xl">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-ink text-white"><Icon name="scan" size={30} stroke={1.8} /></span>
            <h3 className="mt-3 text-center fs-21 font-extrabold">{txt.how}</h3>
            <ol className="mt-4 space-y-3 fs-14.5">
              {(launchIos ? passos.clip : ios && iosXr?.status !== "supported" ? passos.ios : passos.geral
              ).map((t, i) => (
                <li key={i} className="flex gap-3"><b className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs text-white" style={{ background: color }}>{i + 1}</b>{t}</li>
              ))}
            </ol>
            <button type="button" onClick={openAR} className="btn mt-5 h-[52px] w-full fs-16 text-white" style={{ background: color }}>
              {txt.open}
            </button>
            <button type="button" onClick={() => setTips(false)} className="mt-2 w-full py-2 text-sm text-black/60">{txt.later}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Toca a animação do modelo uma vez (ex.: o açaí enchendo o copo) e para no final. */
function playOnce(el: any) {
  try {
    if (!el?.availableAnimations?.length) return;
    el.animationName = el.availableAnimations[0];
    el.currentTime = 0;
    el.play({ repetitions: 1 });
  } catch {}
}
