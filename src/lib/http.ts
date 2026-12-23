import { NextResponse } from "next/server";
import { currentMember, currentRestaurant, restaurantRow, type Member, type Role } from "./auth";

export function ok(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ ...extra, error: message }, { status });
}

/** Garante que há um dono logado. Uso: const r = await owner(); if (r instanceof NextResponse) return r; */
export async function owner() {
  const r = await currentRestaurant();
  if (!r) return fail("Faça login para continuar.", 401);
  return r;
}

/** Dono ou alguém da equipe com uma destas funções. Uso: const c = await crew("caixa"); if (c instanceof NextResponse) return c; */
export async function crew(...roles: Role[]): Promise<NextResponse | { r: any; role: "dono" | Role; member: Member | null }> {
  const r = await currentRestaurant();
  if (r) return { r, role: "dono", member: null };
  const m = await currentMember();
  if (!m) return fail("Faça login para continuar.", 401);
  if (!roles.includes(m.role)) return fail("Seu acesso não permite isso. Fale com o responsável pelo restaurante.", 403);
  return { r: await restaurantRow(m.restaurantId), role: m.role, member: m };
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "restaurante";
}

export { toCents } from "./dinheiro";
