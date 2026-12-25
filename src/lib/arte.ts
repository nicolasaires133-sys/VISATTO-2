// Desenha as artes prontas (post, story, cartão da mesa) no próprio navegador, com a cor, a logo e os pratos da casa.
import QRCode from "qrcode";
import { readable } from "./color";

export type Formato = "post" | "story" | "quadrado";
export const FORMATOS: Record<Formato, { nome: string; uso: string; w: number; h: number }> = {
  post: { nome: "Post", uso: "Feed do Instagram", w: 1080, h: 1350 },
  story: { nome: "Story", uso: "Story e status do WhatsApp", w: 1080, h: 1920 },
  quadrado: { nome: "Quadrado", uso: "Grupos e anúncios", w: 1080, h: 1080 },
};
export type Estilo = "foto" | "cor" | "claro";
export const ESTILOS: Record<Estilo, string> = { foto: "Foto inteira", cor: "Cor da casa", claro: "Claro" };

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => ok(i);
    i.onerror = () => no(new Error("Não foi possível abrir a foto."));
    i.src = src;
  });
}
/** A letra do painel, para a arte combinar com o resto. */
export const fontOf = () => getComputedStyle(document.querySelector("h1") ?? document.body).fontFamily || "system-ui, sans-serif";

function cover(g: CanvasRenderingContext2D, i: HTMLImageElement, x: number, y: number, w: number, h: number, py = 0.5) {
  const k = Math.max(w / i.width, h / i.height), sw = w / k, sh = h / k;
  g.drawImage(i, (i.width - sw) / 2, (i.height - sh) * py, sw, sh, x, y, w, h);
}
function round(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
/** Quebra o texto em linhas e diminui a letra até caber. */
function lines(g: CanvasRenderingContext2D, text: string, font: (px: number) => string, px: number, width: number, max: number, min = 34) {
  for (let s = px; ; s -= 4) {
    g.font = font(s);
    const out: string[] = [];
    let line = "", wide = false;
    for (const w of text.split(/\s+/).filter(Boolean)) {
      const t = line ? `${line} ${w}` : w;
      if (g.measureText(w).width > width) wide = true;
      if (g.measureText(t).width > width && line) { out.push(line); line = w; } else line = t;
    }
    if (line) out.push(line);
    if ((out.length <= max && !wide) || s <= min) return { size: s, out: out.slice(0, max) };
  }
}
async function qr(url: string, w: number, dark = "#141b2d") {
  return loadImage(await QRCode.toDataURL(url, { margin: 1, width: w, errorCorrectionLevel: "M", color: { dark, light: "#ffffff" } }));
}

export type ArtePrato = { formato: Formato; estilo: Estilo; foto: string; chamada: string; nome: string; preco: string; antes?: string; loja: string; logo?: string; cor: string; url: string; comQr: boolean };
export async function artePrato(cv: HTMLCanvasElement, a: ArtePrato) {
  const { w: W, h: H } = FORMATOS[a.formato];
  const [img, logo, code] = await Promise.all([loadImage(a.foto), a.logo ? loadImage(a.logo).catch(() => null) : null, a.comQr ? qr(a.url, 360) : null]);
  await document.fonts?.ready;
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!, F = fontOf(), f = (wt: number) => (px: number) => `${wt} ${px}px ${F}`;
  const cor = readable(a.cor || "#cc4a24"), M = 72, story = a.formato === "story", low = story ? 230 : 0; // no story, a barra do aplicativo cobre a parte de baixo
  const ink = a.estilo === "claro" ? "#141b2d" : "#ffffff";
  g.textBaseline = "alphabetic";
  let top = 0; // onde o texto começa
  if (a.estilo === "foto") {
    cover(g, img, 0, 0, W, H, 0.55);
    const d = g.createLinearGradient(0, H * 0.38, 0, H);
    d.addColorStop(0, "rgba(10,12,18,0)"); d.addColorStop(0.45, "rgba(10,12,18,.62)"); d.addColorStop(1, "rgba(10,12,18,.94)");
    g.fillStyle = d; g.fillRect(0, 0, W, H);
    const u = g.createLinearGradient(0, 0, 0, 300);
    u.addColorStop(0, "rgba(10,12,18,.6)"); u.addColorStop(1, "rgba(10,12,18,0)");
    g.fillStyle = u; g.fillRect(0, 0, W, 300);
  } else {
    g.fillStyle = a.estilo === "cor" ? cor : "#f7f1e7"; g.fillRect(0, 0, W, H);
    if (a.estilo === "cor") {
      const d = g.createRadialGradient(W * 0.5, H * 0.3, 60, W * 0.5, H * 0.4, H * 0.75);
      d.addColorStop(0, "rgba(255,255,255,.2)"); d.addColorStop(1, "rgba(0,0,0,.28)");
      g.fillStyle = d; g.fillRect(0, 0, W, H);
    }
    const y = story ? 330 : a.formato === "post" ? 190 : 160, h = H * (story ? 0.44 : a.formato === "post" ? 0.5 : 0.44);
    g.save(); g.shadowColor = "rgba(20,14,8,.35)"; g.shadowBlur = 60; g.shadowOffsetY = 26; g.fillStyle = "#fff"; round(g, M, y, W - 2 * M, h, 56); g.fill(); g.restore();
    g.save(); round(g, M, y, W - 2 * M, h, 56); g.clip(); cover(g, img, M, y, W - 2 * M, h, 0.58); g.restore();
    top = y + h;
  }
  // loja no alto
  const hy = story ? 210 : 104, L = 76;
  let hx = M;
  if (logo) { g.save(); round(g, M, hy - L / 2 - 14, L, L, 20); g.clip(); g.fillStyle = "#fff"; g.fillRect(M, hy - L / 2 - 14, L, L); cover(g, logo, M, hy - L / 2 - 14, L, L); g.restore(); hx += L + 22; }
  g.fillStyle = ink; g.textAlign = "left";
  const ln = lines(g, a.loja, f(800), 46, W - hx - M, 1, 28);
  g.fillText(ln.out[0] ?? "", hx, hy + 2);
  // de baixo para cima: preço, nome, chamada
  const right = code ? 236 : 0, width = W - 2 * M - (right ? right + 36 : 0);
  let y = H - 84 - low;
  if (code) {
    const s = 212;
    g.fillStyle = "#fff"; round(g, W - M - s - 12, y - s - 34, s + 24, s + 66, 28); g.fill();
    g.drawImage(code, W - M - s, y - s - 24, s, s);
    g.fillStyle = "#141b2d"; g.textAlign = "center"; g.font = f(700)(23); g.fillText("Veja na sua mesa", W - M - s / 2, y + 14);
    g.textAlign = "left";
  }
  if (a.preco) {
    g.font = f(800)(82); g.fillStyle = a.estilo === "claro" ? cor : "#fff"; g.fillText(a.preco, M, y);
    const pw = g.measureText(a.preco).width;
    if (a.antes) {
      g.font = f(600)(40); g.globalAlpha = 0.75; g.fillStyle = ink; g.fillText(a.antes, M + pw + 26, y - 4);
      const aw = g.measureText(a.antes).width; g.fillRect(M + pw + 26, y - 20, aw, 4); g.globalAlpha = 1;
    }
    y -= 112;
  }
  const room = top ? Math.max(1, Math.floor((y - top - (a.chamada ? 116 : 30)) / 74)) : 3;
  const nm = lines(g, a.nome, f(800), story ? 96 : 84, width, Math.min(3, room), 44);
  g.font = f(800)(nm.size); g.fillStyle = ink;
  for (const l of [...nm.out].reverse()) { g.fillText(l, M, y); y -= nm.size * 1.04; }
  if (a.chamada) {
    y -= 28;
    const c = lines(g, a.chamada, f(700), 40, W - 2 * M - 48, 1, 26);
    g.font = f(700)(c.size);
    const cw = g.measureText(c.out[0]).width;
    g.fillStyle = a.estilo === "cor" ? "#fff" : cor; round(g, M, y - 46, cw + 44, 68, 34); g.fill();
    g.fillStyle = a.estilo === "cor" ? cor : "#fff"; g.fillText(c.out[0], M + 22, y + 1);
  }
}

export type CartaoEstilo = "classico" | "cor" | "escuro";
export const CARTOES: Record<CartaoEstilo, string> = { classico: "Clássico", cor: "Cor da casa", escuro: "Escuro" };
/** Cartão da mesa em alta (1200 × 1600), para a gráfica ou para imprimir grande. */
export async function arteMesa(cv: HTMLCanvasElement, a: { estilo: CartaoEstilo; loja: string; logo?: string; cor: string; label: string; url: string; frase: string }) {
  const W = 1200, H = 1600, cor = readable(a.cor || "#cc4a24"), dark = a.estilo !== "classico";
  const [code, logo] = await Promise.all([qr(a.url, 860), a.logo ? loadImage(a.logo).catch(() => null) : null]);
  await document.fonts?.ready;
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!, F = fontOf(), f = (wt: number) => (px: number) => `${wt} ${px}px ${F}`;
  g.fillStyle = a.estilo === "cor" ? cor : a.estilo === "escuro" ? "#0f1522" : "#fff"; g.fillRect(0, 0, W, H);
  if (!dark) { g.fillStyle = cor; g.fillRect(0, 0, W, 30); }
  g.textAlign = "center"; g.fillStyle = dark ? "#fff" : "#141b2d";
  let y = 150;
  if (logo) { g.save(); round(g, W / 2 - 65, 74, 130, 130, 34); g.clip(); g.fillStyle = "#fff"; g.fillRect(W / 2 - 65, 74, 130, 130); cover(g, logo, W / 2 - 65, 74, 130, 130); g.restore(); y = 282; }
  const nm = lines(g, a.loja, f(800), 70, W - 160, 1, 40);
  g.font = f(800)(nm.size); g.fillStyle = dark ? "#fff" : "#141b2d"; g.fillText(nm.out[0] ?? "", W / 2, y);
  const s = logo ? 780 : 840, qy = y + 62;
  g.fillStyle = "#fff"; round(g, (W - s) / 2 - 24, qy - 24, s + 48, s + 48, 48); g.fill();
  if (!dark) { g.strokeStyle = "rgba(20,27,45,.12)"; g.lineWidth = 3; g.stroke(); }
  g.drawImage(code, (W - s) / 2, qy, s, s);
  y = qy + s + 150;
  g.font = f(800)(118); g.fillStyle = dark ? "#fff" : cor; g.fillText(a.label, W / 2, y);
  const tx = lines(g, a.frase, f(600), 42, W - 220, 2, 32);
  g.font = f(600)(tx.size); g.fillStyle = dark ? "rgba(255,255,255,.88)" : "#444b5c";
  y += 78; for (const l of tx.out) { g.fillText(l, W / 2, y); y += tx.size * 1.28; }
  g.font = f(600)(27); g.fillStyle = dark ? "rgba(255,255,255,.62)" : "#80879a"; g.fillText("Visatto · cardápio em 3D", W / 2, H - 44);
}

/** Baixa a arte ou abre o "compartilhar" do celular. */
export async function entregar(cv: HTMLCanvasElement, nome: string, compartilhar: boolean) {
  const blob: Blob = await new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("Não foi possível gerar a imagem."))), "image/png"));
  const file = new File([blob], nome, { type: "image/png" });
  if (compartilhar && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch {}
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
