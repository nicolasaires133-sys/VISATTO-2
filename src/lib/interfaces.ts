// Interfaces do cardápio: cada uma muda a disposição e o clima da tela. A cor é sempre a da casa.
export type InterfaceId = "classico" | "vitrine" | "grade" | "vidro" | "marca" | "revista";
/** jeito de mostrar os pratos */
export type Vista = "lista" | "grade" | "foto" | "revista";
export const INTERFACES: { id: InterfaceId; nome: string; desc: string; vista: Vista }[] = [
  { id: "marca", nome: "Da marca", desc: "A tela inteira na cor da sua logo", vista: "lista" },
  { id: "vitrine", nome: "Vitrine", desc: "Fotos grandes, um prato por vez", vista: "foto" },
  { id: "grade", nome: "Grade", desc: "Dois pratos por linha, para cardápio grande", vista: "grade" },
  { id: "vidro", nome: "Vidro", desc: "Painéis de vidro sobre a foto da casa", vista: "lista" },
  { id: "revista", nome: "Revista", desc: "Calmo e elegante, como um cardápio impresso", vista: "revista" },
  { id: "classico", nome: "Clássico", desc: "Lista simples, com a foto ao lado", vista: "lista" },
];
export const lerInterface = (v: unknown): InterfaceId => (INTERFACES.some((x) => x.id === v) ? (v as InterfaceId) : "classico");
export const vistaDe = (id: InterfaceId) => INTERFACES.find((x) => x.id === id)!.vista;
export const lerCor2 = (v: unknown) => (/^#[0-9a-f]{6}$/i.test(String(v ?? "")) ? String(v).toLowerCase() : "");
