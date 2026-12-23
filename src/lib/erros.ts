import { getDB, newId } from "./db";

export async function logError(path: string, err: unknown) {
  // sem parâmetros do endereço e sem números longos (telefone, documento) ou e-mails
  const clean = (s: string) => s.replace(/\?.*$/, "").replace(/[^\s@]+@[^\s@]+/g, "[e-mail]").replace(/\d{6,}/g, "[número]");
  const db = await getDB();
  await db.query(`INSERT INTO app_errors (id, path, message) VALUES ($1,$2,$3)`, [newId(), clean(path).slice(0, 160), clean(String((err as any)?.message ?? err)).slice(0, 300)]);
  if (Math.random() < 0.1) await db.query(`DELETE FROM app_errors WHERE created_at < NOW() - INTERVAL '30 days'`);
}
