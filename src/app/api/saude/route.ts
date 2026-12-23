import { getDB } from "@/lib/db";
import { fail, ok } from "@/lib/http";

// Para monitores de disponibilidade: o site responde e o banco também.
export const dynamic = "force-dynamic";
export async function GET() {
  const t = Date.now();
  try {
    await (await getDB()).query(`SELECT 1`);
    return ok({ ok: true, banco_ms: Date.now() - t });
  } catch {
    return fail("Banco fora do ar.", 503);
  }
}
