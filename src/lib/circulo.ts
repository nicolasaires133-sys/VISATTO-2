/** Troca o visual com um círculo que se abre a partir do toque (quando o navegador deixa). */
export function emCirculo(fn: () => void, at?: { clientX: number; clientY: number }) {
  const d = document as any, ocupado = document.documentElement.classList.contains("em-circulo");
  if (ocupado || !d.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return fn();
  const x = at?.clientX || innerWidth / 2, y = at?.clientY || 40, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.documentElement.classList.add("em-circulo");
  const t = d.startViewTransition(fn);
  t.ready.then(() => document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 560, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
  t.finished.finally(() => document.documentElement.classList.remove("em-circulo"));
}
