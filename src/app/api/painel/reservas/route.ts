// Reservas de mesa no painel: lista, confirma, recusa, marca chegada e anota as que vêm por telefone.
import { NextResponse } from "next/server";
import { getDB, newId } from "@/lib/db";
import { crew, fail, ok } from "@/lib/http";
import { hojeBR, somaDias, STATUS } from "@/lib/reservas";

export async function GET() {
  const c = await crew("garcom", "caixa");
  if (c instanceof NextResponse) return c;
  const db = await getDB();
  // promessa da política de privacidade: reserva antiga não fica guardada
  await db.query(`DELETE FROM bookings WHERE day < $1::date`, [somaDias(hojeBR(), -90)]);
  const list = await db.query<any>(
    `SELECT id, name, phone, people, to_char(day,'YYYY-MM-DD') AS day, hour, note, status FROM bookings
      WHERE restaurant_id=$1 AND day >= $2::date ORDER BY day, hour, created_at LIMIT 500`,
    [c.r.id, somaDias(hojeBR(), -7)]
  );
  return ok({ bookings: c.role === "garcom" ? list.map((b) => ({ ...b, phone: "" })) : list, today: hojeBR() });
}

export async function POST(req: Request) {
  const c = await crew("caixa");
  if (c instanceof NextResponse) return c;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80), phone = String(b.phone ?? "").replace(/\D/g, "").slice(0, 13);
  const people = Math.round(Number(b.people)), day = String(b.day ?? ""), hour = String(b.hour ?? "");
  if (name.length < 2) return fail("Escreva o nome de quem vem.");
  if (!(people >= 1 && people <= 200)) return fail("Informe quantas pessoas.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(`${day}T12:00:00Z`)) || day < hojeBR() || day > somaDias(hojeBR(), 366)) return fail("Escolha um dia de hoje em diante.");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hour)) return fail("Escolha o horário.");
  const db = await getDB();
  const id = newId() + newId();
  await db.query(`INSERT INTO bookings (id, restaurant_id, name, phone, people, day, hour, note, status) VALUES ($1,$2,$3,$4,$5,$6::date,$7,$8,'confirmada')`, [id, c.r.id, name, phone, people, day, hour, String(b.note ?? "").replace(/\s+/g, " ").trim().slice(0, 200)]);
  return ok({ id });
}

export async function PUT(req: Request) {
  const c = await crew("garcom", "caixa");
  if (c instanceof NextResponse) return c;
  const b = await req.json().catch(() => ({}));
  if (!STATUS.includes(b.status)) return fail("Situação inválida.");
  if (c.role === "garcom" && !["chegou", "faltou", "confirmada"].includes(b.status)) return fail("Seu acesso não permite isso. Fale com o responsável pelo restaurante.", 403);
  const db = await getDB();
  const [u] = await db.query(`UPDATE bookings SET status=$3, updated_at=NOW() WHERE id=$1 AND restaurant_id=$2${c.role === "garcom" ? " AND status IN ('confirmada','chegou','faltou')" : ""} RETURNING id`, [String(b.id ?? ""), c.r.id, b.status]);
  return u ? ok({ ok: true }) : fail("Reserva não encontrada.", 404);
}
