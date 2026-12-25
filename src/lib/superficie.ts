// A mesa que aparece embaixo do prato no 3D da tela (na câmera, a mesa é a do cliente).
export type Superficie = "lisa" | "madeira" | "clara" | "marmore" | "ardosia";
export const SUPERFICIES: { id: Superficie; nome: string; fundo: string }[] = [
  { id: "madeira", nome: "Madeira escura", fundo: "linear-gradient(180deg,#efe4d6 0%,#d8c2a8 34%,#7d583c 70%,#4b2f1e 100%)" },
  { id: "clara", nome: "Madeira clara", fundo: "linear-gradient(180deg,#fbf6ee 0%,#f0e2cc 36%,#d8b88c 72%,#bd9666 100%)" },
  { id: "marmore", nome: "Mármore", fundo: "linear-gradient(180deg,#fdfcfa 0%,#f1efeb 40%,#e2dfda 72%,#cfcbc4 100%)" },
  { id: "ardosia", nome: "Pedra escura", fundo: "linear-gradient(180deg,#e9e7e4 0%,#a9abae 34%,#43484e 70%,#22262b 100%)" },
  { id: "lisa", nome: "Lisa", fundo: "" },
];
export const lerSuperficie = (v: unknown): Superficie => (SUPERFICIES.some((s) => s.id === v) ? (v as Superficie) : "madeira");
export const mesaImg = (s: Superficie) => (s === "lisa" ? "" : `/mesas/${s}.webp`);
