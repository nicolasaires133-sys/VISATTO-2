// "Pratos de hoje": o que está à venda e quantas porções restam. A cozinha e o caixa também usam.
import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { crew, fail, ok } from "@/lib/http";

export async function GET() {
  const c = await crew("cozinha", "caixa");
  if (c instanceof NextResponse) return c;
  const db = await getDB();
  return ok({
    items: await db.query(
      `SELECT i.id, i.name, i.image, i.available, i.stock, COALESCE(c.name,'Sem categoria') AS category
         FROM items i LEFT JOIN categories c ON c.id=i.category_id WHERE i.restaurant_id=$1 ORDER BY c.position NULLS LAST, c.name, i.position, i.name`,
      [c.r.id]
    ),
  });
}

export async function PUT(req: Request) {
  const c = await crew("cozinha", "caixa");
  if (c instanceof NextResponse) return c;
  const b = await req.json().catch(() => ({}));
  const db = await getDB();
  const id = String(b.id || "");
  let rows: any[] = [];
  if (typeof b.available === "boolean")
    // voltar a vender um prato com a contagem zerada: tira a contagem, senão ele continuaria esgotado
    rows = await db.query(`UPDATE items SET available=$3, stock=CASE WHEN $3 AND stock <= 0 THEN NULL ELSE stock END WHERE id=$1 AND restaurant_id=$2 RETURNING id, available, stock`, [id, c.r.id, b.available]);
  else if ("stock" in b) {
    const n = b.stock === null || b.stock === "" ? null : Math.floor(Number(b.stock));
    if (n !== null && !(n >= 0 && n <= 9999)) return fail("Escreva um número de 0 a 9999.");
    rows = await db.query(`UPDATE items SET stock=$3::int, available=CASE WHEN $3::int > 0 THEN TRUE ELSE available END WHERE id=$1 AND restaurant_id=$2 RETURNING id, available, stock`, [id, c.r.id, n]);
  }
  return rows.length ? ok(rows[0]) : fail("Prato não encontrado.", 404);
}
