// Reserva de mesa feita pelo cliente. A casa confirma pelo painel; o cliente vê a resposta no cardápio.
import { getDB, newId } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { isLocked } from "@/lib/empresa";
import { allow, clientIp } from "@/lib/limit";
import { restaurantBySlug } from "@/lib/menu";
import { dataFalada, horarios, lerReserva } from "@/lib/reservas";

type Ctx = { params: Promise<{ slug: string }> };
const txt = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

export async function GET(req: Request, ctx: Ctx) {
  const { slug } = await ctx.params;
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const db = await getDB();
  // o código é comprido e só fica no celular de quem reservou; mesmo assim, nome e telefone não voltam
  const [b] = id ? await db.query(
    `SELECT b.id, b.people, to_char(b.day,'YYYY-MM-DD') AS day, b.hour, b.status FROM bookings b JOIN restaurants r ON r.id=b.restaurant_id WHERE b.id=$1 AND r.slug=$2`, [id, slug]) : [];
  return b ? ok(b) : fail("Reserva não encontrada.", 404);
}

export async function POST(req: Request, ctx: Ctx) {
  const { slug } = await ctx.params;
  const r = await restaurantBySlug(slug);
  if (!r) return fail("Restaurante não encontrado.", 404);
  const b = await req.json().catch(() => ({}));
  const db = await getDB();
  if (b.cancelar) {
    const [c] = await db.query(`UPDATE bookings SET status='cancelada', updated_at=NOW() WHERE id=$1 AND restaurant_id=$2 AND status IN ('pedida','confirmada') RETURNING id`, [String(b.cancelar), r.id]);
    return c ? ok({ ok: true }) : fail("Esta reserva não pode mais ser cancelada por aqui.", 409);
  }
  if (txt(b.site, 10)) return ok({ id: newId() }); // campo invisível: só robô preenche
  const s = lerReserva(r.booking);
  if (!s.on || (await isLocked(r))) return fail("Este restaurante não está recebendo reservas pelo cardápio.", 409);
  const name = txt(b.name, 80), phone = String(b.phone ?? "").replace(/\D/g, "").slice(0, 13);
  const people = Math.round(Number(b.people)), day = String(b.day ?? ""), hour = String(b.hour ?? "");
  if (name.length < 2) return fail("Escreva seu nome.");
  if (phone.length < 10) return fail("Escreva um WhatsApp com DDD.");
  if (!(people >= 1 && people <= s.max)) return fail(`Pelo cardápio dá para reservar até ${s.max} pessoas. Para mais gente, fale com o restaurante.`);
  if (!horarios(r.hours, day, s.antes).includes(hour)) return fail("Esse horário não está mais disponível. Escolha outro.", 409);
  if (b.consent !== true) return fail("Marque que o restaurante pode falar com você sobre a reserva.");
  if (!(await allow(`reserva:${r.id}:${clientIp(req)}`, 6, 3600))) return fail("Muitos pedidos de reserva seguidos. Tente mais tarde.", 429);
  const [dup] = await db.query<{ id: string }>(`SELECT id FROM bookings WHERE restaurant_id=$1 AND phone=$2 AND day=$3::date AND hour=$4 AND status IN ('pedida','confirmada')`, [r.id, phone, day, hour]);
  if (dup) return ok({ id: dup.id, quando: `${dataFalada(day)}, ${hour}` });
  const id = newId() + newId();
  await db.query(`INSERT INTO bookings (id, restaurant_id, name, phone, people, day, hour, note) VALUES ($1,$2,$3,$4,$5,$6::date,$7,$8)`, [id, r.id, name, phone, people, day, hour, txt(b.note, 200)]);
  return ok({ id, quando: `${dataFalada(day)}, ${hour}` });
}
