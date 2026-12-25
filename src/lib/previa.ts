// Prévia: o cardápio de exemplo com o nome e a cor de quem está conhecendo o Visatto. Fica só no link; nada é gravado.
export type Previa = { casa: string; cor: string; ui?: string };
export const CORES = ["#c0392b", "#d9480f", "#b7791f", "#2f7d4f", "#0f766e", "#1d4ed8", "#6d28d9", "#be185d", "#1f2937"];

/** Nome de restaurante: letras, números e pontuação comum. Sem links nem endereços. */
export function lerCasa(v: unknown) {
  const s = String(Array.isArray(v) ? v[0] : v ?? "").normalize("NFC").replace(/[^\p{L}\p{N} &'’.,\-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40).trim();
  return s.length >= 2 && !/(https?|www\.|\.\p{L}{2,}(\s|$))/iu.test(s) ? s : "";
}
export const lerCor = (v: unknown) => { const s = String(Array.isArray(v) ? v[0] : v ?? "").replace(/^#?/, "#"); return /^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : ""; };
export function lerPrevia(casa: unknown, cor: unknown): Previa | null {
  const c = lerCasa(casa);
  return c ? { casa: c, cor: lerCor(cor) } : null;
}
export const linkPrevia = (slug: string, p: Previa, mesa = true) => `/r/${slug}?casa=${encodeURIComponent(p.casa)}${p.cor ? `&cor=${p.cor.slice(1)}` : ""}${p.ui ? `&ui=${p.ui}` : ""}${mesa ? "&mesa=7" : ""}`;
