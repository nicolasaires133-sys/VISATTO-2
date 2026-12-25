"use client";
import { withCpuCanvas } from "./cpu-canvas";

let scanToken: string | null = null;
/** No escâner pelo celular, as chamadas são autorizadas pelo link (sem login). */
export function setScanToken(t: string | null) {
  scanToken = t;
}
let teamMode = false;
/** Área da equipe: as chamadas do 3D valem para o prato de qualquer restaurante (o servidor confere a conta). */
export function setTeamMode(on: boolean) {
  teamMode = on;
}
function authHeaders(): Record<string, string> {
  return scanToken ? { "x-scan-token": scanToken } : teamMode ? { "x-equipe": "1" } : {};
}

export async function api<T = any>(url: string, opts: { method?: string; body?: unknown; timeoutMs?: number } = {}): Promise<T> {
  let res: Response;
  const ctl = opts.timeoutMs ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), opts.timeoutMs) : null;
  try {
    res = await fetch(url, {
      method: opts.method || (opts.body ? "POST" : "GET"),
      headers: { ...(opts.body ? { "Content-Type": "application/json" } : {}), ...authHeaders() },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: "no-store",
      signal: ctl?.signal,
    });
  } catch {
    const err: any = new Error("Sem conexão com a internet. Confira o sinal e tente de novo.");
    err.status = 0;
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fallback = res.status >= 500 ? "O servidor não conseguiu concluir agora. Tente de novo em alguns segundos." : "Algo deu errado. Tente de novo.";
    const err: any = new Error(data?.error || fallback);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data as T;
}

/** Reduz a foto no próprio celular antes de enviar (economiza banco e deixa o cardápio rápido). */
/** Logo em quadrado, sem cortar: completa com a cor da beirada. Logo clara com fundo transparente ganha fundo escuro para não sumir. */
export async function logoQuadrada(file: File, S = 512): Promise<string> {
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) return resizeImage(file, S, 0.9);
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const x = cv.getContext("2d", { willReadFrequently: true })!, k = S / Math.max(img.width, img.height), w = img.width * k, h = img.height * k;
  x.drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
  const px = x.getImageData(0, 0, S, S).data, canto = (Math.ceil((S - h) / 2 + 2) * S + Math.ceil((S - w) / 2 + 2)) * 4;
  let n = 0, clara = 0;
  for (let i = 0; i < px.length; i += 40) if (px[i + 3] > 128) { n++; if (px[i] + px[i + 1] + px[i + 2] > 660) clara++; }
  const solido = px[canto + 3] > 240;
  x.globalCompositeOperation = "destination-over";
  x.fillStyle = solido ? `rgb(${px[canto]},${px[canto + 1]},${px[canto + 2]})` : n && clara / n > 0.8 ? "#1c212c" : "#ffffff";
  x.fillRect(0, 0, S, S);
  return cv.toDataURL("image/jpeg", 0.9);
}

export function resizeImage(file: File, maxSide = 800, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const x = canvas.getContext("2d")!;
      x.fillStyle = "#ffffff"; // PNG com fundo transparente não pode virar foto de fundo preto
      x.fillRect(0, 0, w, h);
      x.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível abrir a imagem."));
    };
    img.src = url;
  });
}

export function emojiFor(name: string, category = "") {
  const s = `${name} ${category}`.toLowerCase();
  const map: [RegExp, string][] = [
    [/pizza/, "🍕"],
    [/hamb|burger|lanche|x-/, "🍔"],
    [/sushi|temaki|japon|sashimi/, "🍣"],
    [/massa|macarr|espaguete|lasanha|nhoque|talharim|penne|ravioli/, "🍝"],
    [/salada|fit|veg/, "🥗"],
    [/frango|galinha|asa/, "🍗"],
    [/carne|picanha|bife|fil[eé]|costela|churras/, "🥩"],
    [/peixe|camar|frutos do mar|salm|til[aá]pia/, "🐟"],
    [/batata|fritas|por[cç][aã]o/, "🍟"],
    [/sobremesa|doce|bolo|torta|pudim|brownie|sorvete|a[cç]a[ií]/, "🍰"],
    [/cerveja|chopp/, "🍺"],
    [/vinho/, "🍷"],
    [/drink|caipi|coquetel|gin/, "🍹"],
    [/suco|refri|bebida|[aá]gua|coca|guaran/, "🥤"],
    [/caf[eé]/, "☕"],
    [/marmita|prato feito|pf|executivo|almo[cç]o|arroz|feij/, "🍱"],
    [/sopa|caldo/, "🍲"],
  ];
  return map.find(([re]) => re.test(s))?.[1] ?? "🍽️";
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [head, b64] = dataUrl.split(",");
  const type = /data:([^;]+)/.exec(head)?.[1] || "application/octet-stream";
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type });
}

const MIME: Record<string, string> = {
  glb: "model/gltf-binary",
  usdz: "model/vnd.usdz+zip",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/**
 * Envia um arquivo do painel e devolve a URL pública.
 * Em produção vai direto do navegador para o Vercel Blob (aceita arquivos grandes);
 * em desenvolvimento vai para o próprio servidor.
 */
export async function uploadFile(body: Blob, name: string, onProgress?: (pct: number) => void): Promise<string> {
  const { mode, prefix } = await api<{ mode: "blob" | "local"; prefix: string }>("/api/painel/upload");
  const ext = (name.split(".").pop() || "").toLowerCase();
  const safe = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .slice(-60);
  if (mode === "blob") {
    const { upload } = await import("@vercel/blob/client");
    const res = await upload(prefix + safe, body, {
      access: "public",
      handleUploadUrl: "/api/painel/upload",
      contentType: MIME[ext] || body.type || "application/octet-stream",
      multipart: body.size > 8 * 1024 * 1024,
      onUploadProgress: onProgress ? (e) => onProgress(Math.round(e.percentage)) : undefined,
      headers: authHeaders(),
    });
    return res.url;
  }
  const res = await fetch(`/api/painel/upload?name=${encodeURIComponent(safe)}`, { method: "POST", body, headers: authHeaders() });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || "Falha no envio do arquivo.");
  onProgress?.(100);
  return data.url as string;
}

/** Converte o modelo GLB em USDZ (formato do iPhone) no próprio navegador, mantendo o tamanho real. */
export async function glbToUsdz(glbUrl: string): Promise<Blob> {
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const { USDZExporter } = await import("three/examples/jsm/exporters/USDZExporter.js");
  const gltf = await new GLTFLoader().loadAsync(glbUrl);
  const arr = await withCpuCanvas(() => new USDZExporter().parseAsync(gltf.scene, {
    quickLookCompatible: true,
    maxTextureSize: 1024, // o USDZ guarda a textura em PNG: 1024 deixa o arquivo ~4× menor
    includeAnchoringProperties: true,
    ar: { anchoring: { type: "plane" }, planeAnchoring: { alignment: "horizontal" } },
  } as any));
  // ancoragem na mesa (sem o prato voando antes) + texturas JPEG, menores
  const { fixUsdz } = await import("./usdz");
  const toJpeg = async (png: Uint8Array) => {
    const bmp = await createImageBitmap(new Blob([png as any], { type: "image/png" }));
    const c = document.createElement("canvas");
    c.width = bmp.width;
    c.height = bmp.height;
    c.getContext("2d")!.drawImage(bmp, 0, 0);
    const b: Blob = await new Promise((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error("jpeg"))), "image/jpeg", 0.86));
    return new Uint8Array(await b.arrayBuffer());
  };
  const raw = arr instanceof Uint8Array ? arr : new Uint8Array(arr as unknown as ArrayBuffer);
  const fixed = await fixUsdz(raw, toJpeg).catch(() => raw);
  return new Blob([fixed as any], { type: "model/vnd.usdz+zip" });
}

/** Tamanho simples para o cliente: só a maior medida, arredondada ("40 cm"). */
export function simpleSize(d?: { w: number; d: number; h: number } | null) {
  if (!d || !d.w) return "";
  return `${Math.round(Math.max(d.w, d.d || 0))} cm`;
}

export function formatDims(d?: { w: number; d: number; h: number } | null) {
  if (!d || !d.w) return "";
  const n = (v: number) => (Math.round(v * 10) / 10).toString().replace(".", ",");
  return `${n(d.w)} × ${n(d.d)} cm, ${n(d.h)} cm de altura`;
}
