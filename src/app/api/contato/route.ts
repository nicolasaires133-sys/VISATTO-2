import { empresa } from "@/lib/empresa";
import { ok } from "@/lib/http";

// Contato público da Visatto: só o que a administração escolheu mostrar. Nunca devolve a chave Pix.
export async function GET() {
  const e = await empresa().catch(() => null);
  return ok({ whatsapp: e?.whatsapp || "", email: e?.email || "" });
}
