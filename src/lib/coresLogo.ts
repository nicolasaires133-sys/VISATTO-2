// Lê as cores da logo no próprio navegador: a principal vira botão e preço; a segunda entra nos detalhes.
export type CoresLogo = { cores: string[]; c1: string; c2: string };
const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
function hsl(r: number, g: number, b: number) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  if (!d) return { h: 0, s: 0, l, c: 0 };
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: d / (1 - Math.abs(2 * l - 1)), l, c: d };
}
const longe = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

/** Trabalha direto nos pontos da imagem (RGBA), para dar para testar fora do navegador. */
export function coresDosPontos(px: ArrayLike<number>): CoresLogo | null {
  type G = { w: number; r: number; g: number; b: number; h: number };
  const cor = Array.from({ length: 24 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
  const cinza = { w: 0, r: 0, g: 0, b: 0 };
  let vistos = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    vistos++;
    const r = px[i], g = px[i + 1], b = px[i + 2], { h, l, c } = hsl(r, g, b);
    if (c < 0.14) { if (l < 0.55) { cinza.w++; cinza.r += r; cinza.g += g; cinza.b += b; } continue; }
    // manda a cor que ocupa mais espaço, com vantagem para a mais viva; quase branco e quase preto quase não contam
    const w = c * (l > 0.93 || l < 0.05 ? 0.1 : 1), k = cor[Math.floor(h / 15) % 24];
    k.w += w; k.r += r * w; k.g += g * w; k.b += b * w;
  }
  if (!vistos) return null;
  // junta vizinhos da roda de cores: um degradê conta como uma cor só
  const livres = new Set(cor.map((_, i) => i)), grupos: G[] = [];
  while (livres.size) {
    const i = [...livres].sort((a, b) => cor[b].w - cor[a].w)[0];
    if (cor[i].w < 0.006 * vistos) break;
    const g = { w: 0, r: 0, g: 0, b: 0 };
    for (const d of [0, -1, 1]) { const j = (i + d + 24) % 24; if (livres.has(j)) { g.w += cor[j].w; g.r += cor[j].r; g.g += cor[j].g; g.b += cor[j].b; livres.delete(j); } }
    const r = g.r / g.w, gg = g.g / g.w, b = g.b / g.w;
    grupos.push({ w: g.w, r, g: gg, b, h: hsl(r, gg, b).h });
  }
  const vivas = grupos.map((g) => hex(g.r, g.g, g.b));
  const escuro = cinza.w > vistos * 0.04 ? hex(cinza.r / cinza.w, cinza.g / cinza.w, cinza.b / cinza.w) : "";
  if (!grupos.length) return { cores: [escuro || "#1f2937", "#8a6d3b", "#b91c1c"], c1: escuro || "#1f2937", c2: "" };
  const outra = grupos.slice(1).find((g) => longe(g.h, grupos[0].h) >= 30 && g.w > grupos[0].w * 0.04);
  return { cores: [...new Set([...vivas.slice(0, 4), ...(escuro ? [escuro] : [])])].slice(0, 5), c1: vivas[0], c2: outra ? hex(outra.r, outra.g, outra.b) : "" };
}
export async function coresDaLogo(src: string): Promise<CoresLogo | null> {
  try {
    const blob = await (await fetch(src)).blob();
    const img = await createImageBitmap(blob), S = 96, cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const x = cv.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(img, 0, 0, S, S);
    return coresDosPontos(x.getImageData(0, 0, S, S).data);
  } catch { return null; }
}
