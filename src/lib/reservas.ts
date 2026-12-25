// Reserva de mesa pelo cardápio: o cliente pede, a casa confirma pelo WhatsApp.
import { brNow } from "./options";
import { readHours } from "./hours";

export type Reserva = { on: boolean; max: number; antes: number; aviso: string; fila: boolean };
export function lerReserva(v: unknown): Reserva {
  let a: any = v;
  if (typeof a === "string") { try { a = JSON.parse(a); } catch { a = {}; } }
  a = a && typeof a === "object" ? a : {};
  const n = (x: unknown, min: number, max: number, d: number) => { const k = Math.round(Number(x)); return Number.isFinite(k) && k >= min && k <= max ? k : d; };
  return { on: Boolean(a.on), max: n(a.max, 1, 60, 10), antes: n(a.antes, 0, 72, 2), aviso: String(a.aviso ?? "").replace(/\s+/g, " ").trim().slice(0, 160), fila: Boolean(a.fila) };
}
export const STATUS = ["pedida", "confirmada", "recusada", "cancelada", "chegou", "faltou"] as const;
export type StatusReserva = (typeof STATUS)[number];
export const LONGE = 60; // dias para a frente

/** Data de hoje em Brasília, como 2027-01-31. */
export const hojeBR = (at: Date = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
export const somaDias = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const dataCurta = (d: string) => { const [, m, x] = d.split("-"); return `${x}/${m}`; };
export function dataFalada(d: string) {
  const w = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"][new Date(`${d}T12:00:00Z`).getUTCDay()];
  return `${w}, ${dataCurta(d)}`;
}
const min = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
const hm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Horários de 30 em 30 minutos em que a casa aceita reserva naquele dia (a última é 1 hora antes de fechar). */
export function horarios(hoursRaw: unknown, day: string, antes: number, at: Date = new Date()): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(`${day}T12:00:00Z`))) return [];
  const today = hojeBR(at);
  if (day < today || day > somaDias(today, LONGE)) return [];
  const h = readHours(hoursRaw), d = h.on ? h.days[new Date(`${day}T12:00:00Z`).getUTCDay()] : { from: "11:00", to: "23:00" };
  if (!d) return [];
  const a = min(d.from), b0 = min(d.to), b = Math.min(b0 <= a ? 24 * 60 : b0, 24 * 60) - (b0 <= a ? 30 : 60);
  // quanto falta em minutos, contando a antecedência pedida pela casa
  const gap = Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 60_000) - brNow(at).min;
  const out: string[] = [];
  for (let m = Math.ceil(a / 30) * 30; m <= b; m += 30) if (gap + m >= antes * 60) out.push(hm(m));
  return out;
}
