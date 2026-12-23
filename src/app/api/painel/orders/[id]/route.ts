import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { crew, ok, fail } from "@/lib/http";

const VALID = ["novo", "preparo", "pronto", "saiu", "entregue", "cancelado"];
// o que cada função pode marcar: a cozinha prepara, o garçom cuida das mesas, o caixa e o dono fazem tudo
const CAN: Record<string, string[]> = { cozinha: ["preparo", "pronto", "saiu"], garcom: ["preparo", "pronto", "entregue"], caixa: VALID, dono: VALID };

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const c = await crew("cozinha", "garcom", "caixa");
  if (c instanceof NextResponse) return c;
  const { r, role } = c;
  const { id } = await ctx.params;
  const b = await req.json().catch(() => ({}));
  if (!VALID.includes(b.status)) return fail("Status inválido.");
  if (!CAN[role].includes(b.status)) return fail("Seu acesso não permite isso. Fale com o responsável pelo restaurante.", 403);
  const db = await getDB();
  // guarda a hora de cada etapa: é com isso que o cardápio prevê quando o próximo pedido fica pronto
  const stamp =
    b.status === "preparo" ? ", accepted_at=COALESCE(accepted_at, NOW())" :
    b.status === "pronto" || b.status === "saiu" ? ", accepted_at=COALESCE(accepted_at, NOW()), ready_at=COALESCE(ready_at, NOW())" :
    b.status === "entregue" ? ", ready_at=COALESCE(ready_at, NOW()), done_at=COALESCE(done_at, NOW())" : "";
  const done = await db.tx(async (t) => {
    if (b.status === "cancelado") await t.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`orders:${r.id}`]);
    // pedido recusado não volta: a quantidade dos pratos já foi devolvida
    const rows = await t.query(
      `UPDATE orders SET status=$3, updated_at=NOW()${stamp} WHERE id=$1 AND restaurant_id=$2 AND status<>'cancelado'${role === "garcom" ? " AND channel='mesa'" : ""} RETURNING id`,
      [id, r.id, b.status]
    );
    if (rows.length && b.status === "cancelado")
      await t.query(
        `UPDATE items i SET stock = i.stock + s.qty FROM (SELECT item_id, SUM(qty)::int AS qty FROM order_items WHERE order_id=$1 AND item_id IS NOT NULL GROUP BY item_id) s
          WHERE i.id = s.item_id AND i.restaurant_id=$2 AND i.stock IS NOT NULL`,
        [id, r.id]
      );
    return rows.length;
  });
  return done ? ok({ ok: true }) : fail("Este pedido não pode mais ser mudado.", 409);
}
