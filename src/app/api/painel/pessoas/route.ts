// Pessoas do restaurante com acesso próprio (cozinha, garçom, caixa). Só o dono cria e bloqueia.
import { NextResponse } from "next/server";
import { getDB, newId } from "@/lib/db";
import { fail, ok, owner } from "@/lib/http";
import { newLink } from "@/lib/pessoas";

export async function GET() {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const db = await getDB();
  return ok({
    people: await db.query(
      `SELECT id, name, role, active, last_seen_at, (link_hash <> '' AND link_expires_at > NOW()) AS waiting FROM staff WHERE restaurant_id=$1 ORDER BY active DESC, created_at`,
      [r.id]
    ),
  });
}

export async function POST(req: Request) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (name.length < 2) return fail("Escreva o nome da pessoa ou do aparelho.");
  if (!["cozinha", "garcom", "caixa"].includes(b.role)) return fail("Escolha a função.");
  const db = await getDB();
  const [{ n }] = await db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM staff WHERE restaurant_id=$1`, [r.id]);
  if (n >= 40) return fail("Você já tem 40 acessos. Apague os que não usa mais.");
  const id = newId();
  await db.query(`INSERT INTO staff (id, restaurant_id, name, role) VALUES ($1,$2,$3,$4)`, [id, r.id, name, b.role]);
  return ok({ id, link: await newLink(id, r.id, req) });
}
