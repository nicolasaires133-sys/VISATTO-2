export type RoleId = "cozinha" | "garcom" | "caixa";
export const ROLES: Record<RoleId, { name: string; icon: string; text: string }> = {
  garcom: { name: "Garçom", icon: "bell", text: "Vê os pedidos e chamados das mesas, lança pedido e fecha a conta." },
  cozinha: { name: "Cozinha", icon: "chef", text: "Vê o que preparar e marca prato esgotado. Não vê valores nem dados de clientes." },
  caixa: { name: "Caixa", icon: "card", text: "Cuida de todos os pedidos, inclusive entrega e retirada. Pode recusar e pausar." },
};
/** Telas que cada função abre; o resto do painel é só do dono. */
export const SCREENS: Record<RoleId, string[]> = { cozinha: ["/painel", "/painel/estoque"], garcom: ["/painel", "/painel/reservas"], caixa: ["/painel", "/painel/reservas", "/painel/estoque"] };
