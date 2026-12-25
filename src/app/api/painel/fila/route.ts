// Fila de espera no painel: ver quem está na porta, chamar, sentar e anotar quem não usa o celular.
import { NextResponse } from "next/server";
import { getDB, newId } from "@/lib/db";
import { FILA_HORAS, FILA_STATUS } from "@/lib/fila";
import { crew, fail, ok } from "@/lib/http";

export async function GET() {
  const c = await crew("garcom", "caixa");
  if (c instanceof NextResponse) return c;
  const db = await getDB();
  await db.query(`DELETE FROM waitlist WHERE restaurant_id=$1 AND created_at < NOW() - INTERVAL '30 days'`, [c.r.id]);
  const list = await db.query<any>(
    `SELECT id, name, phone, people, status, created_at, called_at FROM waitlist WHERE restaurant_id=$1 AND status IN ('esperando','chamado') AND created_at > NOW() - INTERVAL '${FILA_HORAS} hours' ORDER BY created_at, id LIMIT 200`, [c.r.id]);
  return ok({ fila: c.role === "garcom" ? list.map((x) => ({ ...x, phone: "" })) : list });
}
export async function POST(req: Request) {
  const c = await crew("garcom", "caixa");
  if (c instanceof NextResponse) return c;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name ?? "").replace(/\s+/g, " ").trim().slice(0, 60), people = Math.round(Number(b.people));
  if (name.length < 2) return fail("Escreva o nome.");
  if (!(people >= 1 && people <= 30)) return fail("Informe quantas pessoas.");
  const db = await getDB();
  await db.query(`INSERT INTO waitlist (id, restaurant_id, name, phone, people) VALUES ($1,$2,$3,$4,$5)`, [newId() + newId(), c.r.id, name, String(b.phone ?? "").replace(/\D/g, "").slice(0, 13), people]);
  return ok({ ok: true });
}
export async function PUT(req: Request) {
  const c = await crew("garcom", "caixa");
  if (c instanceof NextResponse) return c;
  const b = await req.json().catch(() => ({}));
  if (!FILA_STATUS.includes(b.status)) return fail("Situação inválida.");
  const db = await getDB();
  const [u] = await db.query(`UPDATE waitlist SET status=$3, updated_at=NOW(), called_at=CASE WHEN $3='chamado' THEN NOW() ELSE called_at END WHERE id=$1 AND restaurant_id=$2 RETURNING id`, [String(b.id ?? ""), c.r.id, b.status]);
  return u ? ok({ ok: true }) : fail("Não encontrado na fila.", 404);
}
