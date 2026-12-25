// Pratos servidos só em alguns dias (ex.: feijoada às quartas e sábados).
const CURTO = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const LONGO: Record<string, string[]> = {
  pt: ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  es: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
};
const E: Record<string, string> = { pt: "e", en: "and", es: "y" };
export const DIAS_CURTOS = CURTO;

export function lerDias(v: unknown): number[] {
  let a = v;
  if (typeof a === "string") { try { a = JSON.parse(a); } catch { a = []; } }
  const d = Array.isArray(a) ? [...new Set(a.map(Number))].filter((n) => Number.isInteger(n) && n >= 0 && n <= 6).sort() : [];
  return d.length === 7 ? [] : d; // todos os dias é o mesmo que nenhum limite
}
/** Dia do salão no horário de Brasília: até as 5 da manhã ainda vale o dia anterior. */
export function diaDoSalao(at: Date = new Date()) {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short" }).format(new Date(at.getTime() - 5 * 3600_000));
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p);
}
export const servidoHoje = (dias: number[] | undefined, at?: Date) => !dias?.length || dias.includes(diaDoSalao(at));
export function nomesDosDias(dias: number[], lang = "pt") {
  const n = dias.map((d) => (LONGO[lang] ?? LONGO.pt)[d]);
  return n.length > 1 ? `${n.slice(0, -1).join(", ")} ${E[lang] ?? "e"} ${n[n.length - 1]}` : n[0] ?? "";
}
