import { NextResponse } from "next/server";
import { crew, ok, fail } from "@/lib/http";
import { cleanPhone, readLoyalty, redeem, stampsOf } from "@/lib/loyalty";

// A equipe entregou o prêmio do cartão fidelidade: o cartão desse WhatsApp recomeça do zero.
export async function POST(req: Request) {
  const c = await crew("caixa");
  if (c instanceof NextResponse) return c;
  const r = c.r;
  const b = await req.json().catch(() => ({}));
  const phone = cleanPhone(b.phone);
  const l = readLoyalty(r.loyalty);
  if (!l.on) return fail("O cartão fidelidade está desligado.");
  const s = await stampsOf(r.id, phone, l);
  if (!s.ready) return fail("Este cliente ainda não completou o cartão.");
  await redeem(r.id, phone, String(b.orderId || "").slice(0, 40));
  return ok({ ok: true });
}
