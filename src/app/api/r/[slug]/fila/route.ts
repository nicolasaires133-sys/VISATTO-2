// Fila de espera: o cliente entra pelo QR da porta e acompanha a posição no celular.
import { getDB, newId } from "@/lib/db";
import { isLocked } from "@/lib/empresa";
import { FILA_HORAS } from "@/lib/fila";
import { fail, ok } from "@/lib/http";
import { allow, clientIp } from "@/lib/limit";
import { restaurantBySlug } from "@/lib/menu";
import { lerReserva } from "@/lib/reservas";

type Ctx = { params: Promise<{ slug: string }> };
const VALE = `created_at > NOW() - INTERVAL '${FILA_HORAS} hours'`;

async function vez(rid: string, id: string) {
  const db = await getDB();
  const [me] = await db.query(`SELECT id, status, people, created_at FROM waitlist WHERE id=$1 AND restaurant_id=$2 AND ${VALE}`, [id, rid]);
  if (!me) return null;
  const [x] = await db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM waitlist WHERE restaurant_id=$1 AND status='esperando' AND ${VALE} AND (created_at, id) < ($2::timestamptz, $3)`, [rid, me.created_at, id]);
  return { id: me.id, status: me.status, people: me.people, na_frente: x.n };
}

export async function GET(req: Request, ctx: Ctx) {
  const { slug } = await ctx.params;
  const r = await restaurantBySlug(slug);
  if (!r) return fail("Restaurante não encontrado.", 404);
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (id) { const v = await vez(r.id, id); return v ? ok(v) : fail("Seu lugar na fila não foi encontrado.", 404); }
  const db = await getDB();
  const [x] = await db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM waitlist WHERE restaurant_id=$1 AND status='esperando' AND ${VALE}`, [r.id]);
  return ok({ esperando: x.n });
}

export async function POST(req: Request, ctx: Ctx) {
  const { slug } = await ctx.params;
  const r = await restaurantBySlug(slug);
  if (!r) return fail("Restaurante não encontrado.", 404);
  const b = await req.json().catch(() => ({}));
  const db = await getDB();
  if (b.sair) {
    await db.query(`UPDATE waitlist SET status='desistiu', updated_at=NOW() WHERE id=$1 AND restaurant_id=$2 AND status IN ('esperando','chamado')`, [String(b.sair), r.id]);
    return ok({ ok: true });
  }
  if (String(b.site ?? "").trim()) return ok({ id: newId(), status: "esperando", people: 1, na_frente: 0 });
  if (!lerReserva(r.booking).fila || (await isLocked(r))) return fail("A fila pelo celular está desligada. Fale com a recepção.", 409);
  const name = String(b.name ?? "").replace(/\s+/g, " ").trim().slice(0, 60), phone = String(b.phone ?? "").replace(/\D/g, "").slice(0, 13), people = Math.round(Number(b.people));
  if (name.length < 2) return fail("Escreva seu nome.");
  if (phone && phone.length < 10) return fail("Escreva o WhatsApp com DDD, ou deixe vazio.");
  if (!(people >= 1 && people <= 30)) return fail("Informe quantas pessoas.");
  // o Wi-Fi da casa é o mesmo para todo mundo na porta: limite folgado
  if (!(await allow(`fila:${r.id}:${clientIp(req)}`, 40, 3600))) return fail("Muitas entradas seguidas. Fale com a recepção.", 429);
  if (phone) {
    const [dup] = await db.query<{ id: string }>(`SELECT id FROM waitlist WHERE restaurant_id=$1 AND phone=$2 AND status IN ('esperando','chamado') AND ${VALE}`, [r.id, phone]);
    // o mesmo telefone volta para o lugar que já tinha, sem duplicar; o código não é devolvido a quem só sabe o número
    if (dup) return fail("Este WhatsApp já está na fila. Abra a fila no celular em que você entrou ou fale com a recepção.", 409);
  }
  const id = newId() + newId();
  await db.query(`INSERT INTO waitlist (id, restaurant_id, name, phone, people) VALUES ($1,$2,$3,$4,$5)`, [id, r.id, name, phone, people]);
  return ok(await vez(r.id, id));
}
