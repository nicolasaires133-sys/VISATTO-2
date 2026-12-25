// Planos do Visatto: um lugar só para preço e recursos (site, painel e cobrança usam daqui).
export type PlanId = "essencial" | "profissional";
export const PLANS: Record<PlanId, { name: string; cents: number; sub: string; features: string[] }> = {
  essencial: {
    name: "Essencial",
    cents: 149_00,
    sub: "Para começar com o cardápio e os pedidos.",
    features: ["Cardápio digital e em papel", "Pedidos na mesa, entrega e retirada", "Conta da mesa com Pix", "Selo igual ao 3D e convite em 3D", "Reserva de mesa e fila de espera", "Cardápio na TV e no tablet", "Acesso separado para a equipe", "Cupons de desconto"],
  },
  profissional: {
    name: "Profissional",
    cents: 299_00,
    sub: "Para vender mais e trazer o cliente de volta.",
    features: ["Tudo do Essencial", "Cartão fidelidade", "Lucro de cada prato", "Convite para avaliar no Google"],
  },
};
export const isPlan = (v: unknown): v is PlanId => v === "essencial" || v === "profissional";

export type PlanStatus = "teste" | "ativo" | "vencendo" | "tolerancia" | "vencido" | "cortesia";
export type PlanState = {
  plan: string;
  status: PlanStatus;
  until: string | null;
  /** dias inteiros que faltam (negativo: já passou) */
  days: number | null;
  /** recursos do Profissional liberados (no teste, tudo fica liberado) */
  pro: boolean;
};
/** Depois do vencimento, a conta segue normal por estes dias. */
export const GRACE_DAYS = 3;

export function planState(r: { plan?: string | null; trial_ends_at?: string | Date | null; paid_until?: string | Date | null }, now = Date.now()): PlanState {
  const plan = r.plan || "trial";
  const end = plan === "trial" ? r.trial_ends_at : isPlan(plan) ? r.paid_until : null;
  if (!end) return { plan, status: "cortesia", until: null, days: null, pro: true };
  const left = (new Date(end).getTime() - now) / 86_400_000;
  const status: PlanStatus = left > 0 ? (plan === "trial" ? "teste" : left <= 5 ? "vencendo" : "ativo") : left > -GRACE_DAYS ? "tolerancia" : "vencido";
  return { plan, status, until: new Date(end).toISOString(), days: Math.ceil(left), pro: plan !== "essencial" };
}
