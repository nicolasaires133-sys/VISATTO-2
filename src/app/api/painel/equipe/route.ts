// Área da equipe: restaurantes, pratos e pedidos de 3D. Só para as contas de ADMIN_ACCOUNTS.
import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { fail, ok, owner } from "@/lib/http";
import { adminAccounts, isAdminAccount } from "@/lib/admin";

export async function GET(req: Request) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  if (!isAdminAccount(r.id)) {
    // enquanto ninguém foi definido, a conta vê o próprio código para ligar a área; depois, a área não existe para os outros
    return adminAccounts().length ? fail("Página não encontrada.", 404) : ok({ off: true, account: r.id });
  }
  const db = await getDB();
  const rid = new URL(req.url).searchParams.get("r");
  if (rid) {
    const [restaurant] = await db.query(`SELECT id, name, slug FROM restaurants WHERE id=$1`, [rid]);
    if (!restaurant) return fail("Restaurante não encontrado.", 404);
    const items = await db.query(
      `SELECT i.id, i.name, i.image, c.name AS category, i.model_status, i.model_published, i.model_requested_at
         FROM items i LEFT JOIN categories c ON c.id=i.category_id
        WHERE i.restaurant_id=$1
        ORDER BY (i.model_requested_at IS NOT NULL AND NOT i.model_published) DESC, i.model_requested_at, c.position, i.position, i.name`,
      [rid]
    );
    return ok({ restaurant, items });
  }
  return ok({
    restaurants: await db.query(
      `SELECT r.id, r.name, r.slug, COUNT(i.id)::int AS items,
              COUNT(i.id) FILTER (WHERE i.model_published)::int AS models,
              COUNT(i.id) FILTER (WHERE i.model_requested_at IS NOT NULL AND NOT i.model_published)::int AS requests
         FROM restaurants r LEFT JOIN items i ON i.restaurant_id=r.id
        GROUP BY r.id ORDER BY requests DESC, r.name LIMIT 1000`
    ),
  });
}
