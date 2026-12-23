// O cliente digita o cupom na sacola: confere se vale. O desconto final é recalculado quando o pedido chega.
import { getDB } from "@/lib/db";
import { ok, fail } from "@/lib/http";
import { restaurantBySlug } from "@/lib/menu";
import { allow, clientIp } from "@/lib/limit";
import { cleanCode } from "@/lib/coupons";
import { couponProblem, findCoupon } from "@/lib/couponCheck";

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const r = await restaurantBySlug(slug);
  if (!r) return fail("Restaurante não encontrado.", 404);
  if (!(await allow(`cupom:${r.id}:${clientIp(req)}`, 30, 600))) return fail("Muitas tentativas de cupom. Aguarde alguns minutos.", 429);
  const b = await req.json().catch(() => ({}));
  const code = cleanCode(b.code);
  if (!code) return fail("Digite o código do cupom.");
  const db = await getDB();
  const c = await findCoupon(db, r.id, code);
  const why = await couponProblem(db, r.id, c, { subtotal: Math.max(0, Math.round(Number(b.subtotal) || 0)), phone: String(b.phone || ""), pickup: b.pickup === true });
  if (why || !c) return fail(why || "Cupom inválido.", 404);
  return ok({ code: c.code, kind: c.kind, value: c.value, min_order_cents: c.min_order_cents });
}
