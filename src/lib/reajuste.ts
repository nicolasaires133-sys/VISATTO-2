// Reajuste de preços de vários pratos de uma vez, com arredondamento.
export type Arredonda = "nao" | "90" | "50" | "inteiro";
export const ARREDONDAR: { id: Arredonda; nome: string }[] = [
  { id: "90", nome: "Terminar em ,90" },
  { id: "50", nome: "De 50 em 50 centavos" },
  { id: "inteiro", nome: "Valor cheio" },
  { id: "nao", nome: "Sem arredondar" },
];
export function novoPreco(cents: number, pct: number, r: Arredonda) {
  if (!cents || !pct) return cents;
  const v = cents * (1 + pct / 100);
  const n = r === "90" ? Math.round((v - 90) / 100) * 100 + 90 : r === "50" ? Math.round(v / 50) * 50 : r === "inteiro" ? Math.round(v / 100) * 100 : Math.round(v);
  // o arredondamento nunca vai contra o pedido: aumento não baixa preço, desconto não sobe
  if (pct > 0 && n < cents) return cents;
  if (pct < 0 && n > cents) return cents;
  return Math.max(10, n);
}
