import { createHash, randomBytes } from "node:crypto";
import { getDB } from "./db";

export const linkHash = (t: string) => createHash("sha256").update(t).digest("hex");

/** Link de entrada: vale por 48 horas e funciona uma vez só. No banco fica só o embaralhado. */
export async function newLink(staffId: string, restaurantId: string, req: Request) {
  const token = randomBytes(24).toString("base64url");
  const db = await getDB();
  await db.query(`UPDATE staff SET link_hash=$3, link_expires_at=NOW() + INTERVAL '48 hours' WHERE id=$1 AND restaurant_id=$2`, [staffId, restaurantId, linkHash(token)]);
  return `${process.env.APP_URL || new URL(req.url).origin}/acesso/${token}`;
}
