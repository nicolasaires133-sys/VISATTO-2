// Administração da Visatto: contas, planos, pagamentos, interessados, 3D e saúde do sistema.
// Só para as contas de ADMIN_ACCOUNTS (variável da Vercel).
import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { getDB } from "@/lib/db";
import { fail, ok, owner } from "@/lib/http";
import { adminAccounts, isAdminAccount } from "@/lib/admin";
import { empresa, saveEmpresa } from "@/lib/empresa";
import { isPlan, planState } from "@/lib/plans";
import { linkHash } from "@/lib/pessoas";
import { normalizePixKey } from "@/lib/pix";

export async function GET(req: Request) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  if (!isAdminAccount(r.id)) {
    // enquanto ninguém foi definido, a conta vê o próprio código para ligar a área; depois, a área não existe para os outros
    return adminAccounts().length ? fail("Página não encontrada.", 404) : ok({ off: true, account: r.id });
  }
  const db = await getDB();
  const q = new URL(req.url).searchParams;
  const rid = q.get("r");
  if (rid) {
    const [x] = await db.query(`SELECT id, name, slug, whatsapp, plan, trial_ends_at, paid_until, created_at FROM restaurants WHERE id=$1`, [rid]);
    if (!x) return fail("Restaurante não encontrado.", 404);
    const items = await db.query(
      `SELECT i.id, i.name, i.image, c.name AS category, i.model_status, i.model_published, i.model_requested_at
         FROM items i LEFT JOIN categories c ON c.id=i.category_id
        WHERE i.restaurant_id=$1
        ORDER BY (i.model_requested_at IS NOT NULL AND NOT i.model_published) DESC, i.model_requested_at, c.position, i.position, i.name`,
      [rid]
    );
    const payments = await db.query(`SELECT id, plan, amount_cents, code, status, created_at, paid_at FROM plan_payments WHERE restaurant_id=$1 AND status<>'aberto' ORDER BY created_at DESC LIMIT 24`, [rid]);
    return ok({ restaurant: { ...x, state: planState(x) }, items, payments });
  }
  const [rows, payments, leads, errors, [counts]] = await Promise.all([
    db.query(
      `SELECT r.id, r.name, r.slug, r.whatsapp, r.plan, r.trial_ends_at, r.paid_until, r.created_at,
              (SELECT COUNT(*)::int FROM items i WHERE i.restaurant_id=r.id) AS items,
              (SELECT COUNT(*)::int FROM items i WHERE i.restaurant_id=r.id AND i.model_published) AS models,
              (SELECT COUNT(*)::int FROM items i WHERE i.restaurant_id=r.id AND i.model_requested_at IS NOT NULL AND NOT i.model_published) AS requests,
              (SELECT COUNT(*)::int FROM orders o WHERE o.restaurant_id=r.id AND o.status<>'cancelado' AND o.created_at > NOW() - INTERVAL '30 days') AS orders30,
              (SELECT MAX(o.created_at) FROM orders o WHERE o.restaurant_id=r.id) AS last_order
         FROM restaurants r ORDER BY r.created_at DESC LIMIT 1000`
    ),
    db.query(`SELECT id, restaurant_id, restaurant_name, plan, amount_cents, code, informed_at FROM plan_payments WHERE status='informado' ORDER BY informed_at`),
    db.query(`SELECT id, name, restaurant, phone, city, topic, message, status, created_at FROM leads ORDER BY (status='novo') DESC, created_at DESC LIMIT 200`),
    db.query(`SELECT path, message, COUNT(*)::int AS n, MAX(created_at) AS last FROM app_errors WHERE created_at > NOW() - INTERVAL '7 days' GROUP BY path, message ORDER BY last DESC LIMIT 30`),
    db.query(`SELECT COALESCE(SUM(amount_cents) FILTER (WHERE paid_at > date_trunc('month', NOW())),0)::int AS month FROM plan_payments WHERE status='pago'`),
  ]);
  return ok({ restaurants: rows.map((x) => ({ ...x, state: planState(x) })), payments, leads, errors, received: counts.month, empresa: await empresa(true) });
}

export async function POST(req: Request) {
  const r = await owner();
  if (r instanceof NextResponse) return r;
  if (!isAdminAccount(r.id)) return fail("Página não encontrada.", 404);
  const b = await req.json().catch(() => ({}));
  const id = String(b.id || "");
  const db = await getDB();
  switch (b.action) {
    // confere no banco e libera 1 mês. Só conta uma vez, mesmo com dois cliques.
    case "confirmar": {
      const done = await db.tx(async (t) => {
        const [p] = await t.query(`UPDATE plan_payments SET status='pago', paid_at=NOW() WHERE id=$1 AND status='informado' RETURNING restaurant_id, plan`, [id]);
        if (!p) return false;
        // o mês novo começa no fim do período atual (teste ou assinatura), para ninguém perder dias
        await t.query(
          `UPDATE restaurants SET paid_until = GREATEST(NOW(), CASE WHEN plan='trial' THEN trial_ends_at WHEN plan IN ('essencial','profissional') THEN paid_until END) + INTERVAL '1 month', plan=$2 WHERE id=$1`,
          [p.restaurant_id, p.plan]
        );
        return true;
      });
      return done ? ok({ ok: true }) : fail("Este pagamento já foi resolvido.", 409);
    }
    case "nao-recebido": {
      const rows = await db.query(`UPDATE plan_payments SET status='recusado' WHERE id=$1 AND status='informado' RETURNING id`, [id]);
      return rows.length ? ok({ ok: true }) : fail("Este pagamento já foi resolvido.", 409);
    }
    case "plano": {
      const plan = String(b.plan || "");
      if (!["trial", "cortesia"].includes(plan) && !isPlan(plan)) return fail("Escolha a situação da conta.");
      const days = Math.floor(Number(b.days));
      if (plan !== "cortesia" && !(days >= 1 && days <= 400)) return fail("Escreva de 1 a 400 dias.");
      const col = plan === "trial" ? "trial_ends_at" : "paid_until";
      const rows = plan === "cortesia"
        ? await db.query(`UPDATE restaurants SET plan='cortesia' WHERE id=$1 RETURNING id`, [id])
        : await db.query(`UPDATE restaurants SET plan=$2, ${col}=NOW() + ($3::int * INTERVAL '1 day') WHERE id=$1 RETURNING id`, [id, plan, days]);
      return rows.length ? ok({ ok: true }) : fail("Restaurante não encontrado.", 404);
    }
    // suporte: cria o link de senha nova para mandar ao dono (vale 24 horas, funciona uma vez)
    case "senha": {
      if (isAdminAccount(id)) return fail("Troque a senha desta conta em Configurações.");
      const [x] = await db.query(`SELECT id FROM restaurants WHERE id=$1`, [id]);
      if (!x) return fail("Restaurante não encontrado.", 404);
      const token = randomBytes(32).toString("base64url");
      await db.query(`DELETE FROM password_resets WHERE restaurant_id=$1`, [id]);
      await db.query(`INSERT INTO password_resets (token_hash, restaurant_id, expires_at) VALUES ($1,$2, NOW() + INTERVAL '24 hours')`, [linkHash(token), id]);
      return ok({ link: `${process.env.APP_URL || new URL(req.url).origin}/redefinir-senha?token=${token}` });
    }
    case "interessado": {
      if (b.status === "apagar") await db.query(`DELETE FROM leads WHERE id=$1`, [id]);
      else if (["novo", "falando", "fechou", "perdido"].includes(b.status)) await db.query(`UPDATE leads SET status=$2 WHERE id=$1`, [id, b.status]);
      else return fail("Situação inválida.");
      return ok({ ok: true });
    }
    case "empresa": {
      const t = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
      let wa = String(b.whatsapp ?? "").replace(/\D/g, "").slice(0, 13);
      if (wa && wa.length <= 11) wa = `55${wa}`;
      if (wa && wa.length < 12) return fail("O WhatsApp precisa ter DDD.");
      const email = t(b.email, 120).toLowerCase();
      if (email && !/^\S+@\S+\.\S+$/.test(email)) return fail("E-mail inválido.");
      const raw = t(b.pix_key, 120);
      // celular sem +55 seria lido como CPF: o painel manda o tipo da chave
      const key = raw ? normalizePixKey(b.pix_type === "celular" ? `+55${raw.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "")}` : raw) : "";
      if (key && !/^([^@\s]+@[^@\s]+\.[a-z]{2,}|[0-9a-f-]{36}|\+55\d{10,11}|\d{11}|\d{14})$/i.test(key)) return fail("A chave Pix parece incompleta.");
      if (key && (!t(b.pix_name, 60) || !t(b.pix_city, 40))) return fail("Escreva o nome e a cidade de quem recebe o Pix.");
      if (b.enforce === true && !key && !wa) return fail("Antes de ligar o bloqueio, preencha a chave Pix ou o WhatsApp, para o restaurante conseguir assinar.");
      await saveEmpresa({ whatsapp: wa, email, pix_key: key, pix_name: t(b.pix_name, 60), pix_city: t(b.pix_city, 40), enforce: b.enforce === true });
      return ok({ ok: true });
    }
  }
  return fail("Ação desconhecida.");
}
