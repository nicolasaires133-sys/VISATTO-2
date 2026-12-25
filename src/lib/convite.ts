// Convite em 3D: quem recebe abre o prato, coloca na própria mesa e já vê quando e onde é.
import { hojeBR } from "./reservas";
export const OCASIOES = [
  { id: "jantar", botao: "Jantar", frase: "te chamou para jantar" },
  { id: "almoco", botao: "Almoço", frase: "te chamou para almoçar" },
  { id: "cafe", botao: "Café", frase: "te chamou para um café" },
  { id: "aniversario", botao: "Aniversário", frase: "te chamou para comemorar o aniversário" },
  { id: "encontro", botao: "Encontro", frase: "quer sair com você" },
  { id: "olha", botao: "Só mostrar", frase: "quer te mostrar este prato" },
] as const;
export type Convite = { de: string; tipo: (typeof OCASIOES)[number]["id"]; dia: string; hora: string };
// o texto do convite é sempre nosso: só o primeiro nome é livre, para o link não servir de recado falso
export const lerNome = (v: unknown) => String(Array.isArray(v) ? v[0] : v ?? "").replace(/[^\p{L} '’-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 20).trim();
export function lerConvite(s: Record<string, unknown>): Convite {
  const tipo = OCASIOES.find((o) => o.id === s.tipo)?.id ?? "olha", dia = String(s.dia ?? ""), hora = String(s.hora ?? "");
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(dia) && !Number.isNaN(Date.parse(`${dia}T12:00:00Z`));
  return { de: lerNome(s.de), tipo, dia: ok ? dia : "", hora: ok && /^([01]\d|2[0-3]):[0-5]\d$/.test(hora) ? hora : "" };
}
export const passou = (c: Convite) => !!c.dia && c.dia < hojeBR();
export const linkConvite = (slug: string, prato: string, c: Convite) => `/r/${slug}/convite?prato=${prato}&tipo=${c.tipo}${c.de ? `&de=${encodeURIComponent(c.de)}` : ""}${c.dia ? `&dia=${c.dia}` : ""}${c.dia && c.hora ? `&hora=${c.hora}` : ""}`;
