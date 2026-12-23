// "Quero uma demonstração": guarda o contato de quem se interessou pelo site.
import { getDB, newId } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { allow, clientIp } from "@/lib/limit";

const txt = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  if (txt(b.site, 10)) return ok({ ok: true }); // campo invisível: só robô preenche
  const name = txt(b.name, 80), phone = String(b.phone ?? "").replace(/\D/g, "").slice(0, 13);
  if (name.length < 2) return fail("Escreva seu nome.");
  if (phone.length < 10) return fail("Escreva um WhatsApp com DDD.");
  if (b.consent !== true) return fail("Marque que podemos falar com você pelo WhatsApp.");
  if (!(await allow(`lead:${clientIp(req)}`, 5, 3600))) return fail("Já recebemos seu contato. Aguarde nosso retorno.", 429);
  const db = await getDB();
  const [dup] = await db.query(`SELECT 1 FROM leads WHERE phone=$1 AND created_at > NOW() - INTERVAL '1 day'`, [phone]);
  if (!dup)
    await db.query(`INSERT INTO leads (id, name, restaurant, phone, city, topic, message) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [
      newId(), name, txt(b.restaurant, 80), phone, txt(b.city, 60), b.topic === "3d" ? "3d" : "demonstracao", txt(b.message, 500),
    ]);
  return ok({ ok: true });
}
