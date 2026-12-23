// Entrada da equipe pelo link que o dono mandou. O link só é gasto quando a pessoa toca em Entrar
// (o WhatsApp abre links sozinho para montar a prévia, e isso não pode gastar o acesso).
import { getDB } from "@/lib/db";
import { createCrewSession, getRestaurantId } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { allow, clientIp } from "@/lib/limit";
import { linkHash } from "@/lib/pessoas";

const FIND = `SELECT s.id, s.name, s.role, s.version, r.name AS restaurant FROM staff s JOIN restaurants r ON r.id=s.restaurant_id
               WHERE s.link_hash=$1 AND s.active AND s.link_expires_at > NOW()`;
const GONE = "Este link venceu ou já foi usado. Peça um link novo ao responsável pelo restaurante.";

export async function POST(req: Request) {
  if (!(await allow(`acesso:${clientIp(req)}`, 60, 600))) return fail("Muitas tentativas. Aguarde alguns minutos.", 429);
  const b = await req.json().catch(() => ({}));
  const token = String(b.token || "");
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return fail(GONE, 404);
  const db = await getDB();
  const h = linkHash(token);
  const [m] = await db.query(FIND, [h]);
  if (!m) return fail(GONE, 404);
  const ownerHere = !!(await getRestaurantId());
  if (!b.enter) return ok({ name: m.name, role: m.role, restaurant: m.restaurant, ownerHere });
  if (ownerHere) return fail("Este aparelho já está com o acesso do dono. Abra o link no celular da pessoa.", 409);
  const used = await db.query(`UPDATE staff SET link_hash='', last_seen_at=NOW() WHERE id=$1 AND link_hash=$2 RETURNING id`, [m.id, h]);
  if (!used.length) return fail(GONE, 404);
  await createCrewSession(m as { id: string; version: number });
  return ok({ ok: true });
}
