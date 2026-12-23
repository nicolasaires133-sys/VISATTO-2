// Dados da empresa Visatto (contato, Pix que recebe as assinaturas e regra de bloqueio).
// Quem preenche é a administração, pelo painel; nada disso fica escrito no código.
import { getDB } from "./db";
import { isAdminAccount } from "./admin";
import { planState } from "./plans";

export type Empresa = { whatsapp: string; email: string; pix_key: string; pix_name: string; pix_city: string; enforce: boolean };
const EMPTY: Empresa = { whatsapp: "", email: "", pix_key: "", pix_name: "", pix_city: "", enforce: false };
let cache: { at: number; v: Empresa } | null = null;

export async function empresa(fresh = false): Promise<Empresa> {
  if (!fresh && cache && Date.now() - cache.at < 30_000) return cache.v;
  const db = await getDB();
  const [row] = await db.query<{ value: string }>(`SELECT value FROM app_settings WHERE key='empresa'`);
  let v = EMPTY;
  try {
    v = { ...EMPTY, ...JSON.parse(row?.value || "{}") };
  } catch {}
  cache = { at: Date.now(), v };
  return v;
}

export async function saveEmpresa(v: Empresa) {
  const db = await getDB();
  await db.query(`INSERT INTO app_settings (key, value) VALUES ('empresa',$1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value`, [JSON.stringify(v)]);
  cache = { at: Date.now(), v };
}

/** Assinatura vencida além da tolerância, com o bloqueio ligado: os pedidos pelo celular param; o cardápio continua no ar. */
export async function isLocked(r: Record<string, any>) {
  if (planState(r).status !== "vencido" || isAdminAccount(r.id)) return false;
  return (await empresa()).enforce;
}
