// Camada de banco de dados.
// - Em produção: Postgres (Neon) via DATABASE_URL.
// - Em desenvolvimento local, sem DATABASE_URL: PGlite (Postgres embutido, salvo em ./.data).
// As duas opções têm a mesma interface: query(sql, params) -> linhas.

type Row = Record<string, any>;
export type Tx = { query: <T = any>(sql: string, params?: unknown[]) => Promise<T[]> };
export type DB = {
  query: <T = Row>(sql: string, params?: unknown[]) => Promise<T[]>;
  exec: (sql: string) => Promise<void>;
  /** Tudo ou nada: se qualquer passo falhar, nada fica gravado. */
  tx: <R>(fn: (t: Tx) => Promise<R>) => Promise<R>;
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS restaurants (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  whatsapp TEXT DEFAULT '',
  address TEXT DEFAULT '',
  primary_color TEXT DEFAULT '#E4572E',
  delivery_enabled BOOLEAN DEFAULT TRUE,
  dine_in_enabled BOOLEAN DEFAULT TRUE,
  delivery_fee_cents INTEGER DEFAULT 0,
  min_order_cents INTEGER DEFAULT 0,
  ai_name TEXT DEFAULT 'Garçom',
  ai_tone TEXT DEFAULT 'simpático e direto',
  ai_instructions TEXT DEFAULT '',
  plan TEXT DEFAULT 'trial',
  trial_ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  position INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS categories_rest ON categories(restaurant_id);

CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  price_cents INTEGER NOT NULL DEFAULT 0,
  image TEXT DEFAULT '',
  serves INTEGER DEFAULT 1,
  tags JSONB DEFAULT '[]'::jsonb,
  available BOOLEAN DEFAULT TRUE,
  featured BOOLEAN DEFAULT FALSE,
  position INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS items_rest ON items(restaurant_id);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  number INTEGER NOT NULL,
  channel TEXT NOT NULL,
  table_label TEXT DEFAULT '',
  customer_name TEXT DEFAULT '',
  customer_phone TEXT DEFAULT '',
  address TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'novo',
  subtotal_cents INTEGER NOT NULL DEFAULT 0,
  delivery_fee_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL DEFAULT 0,
  ai_cents INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS orders_rest_created ON orders(restaurant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_id TEXT,
  name TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  qty INTEGER NOT NULL,
  notes TEXT DEFAULT '',
  via_ai BOOLEAN DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS chat_events (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  channel TEXT DEFAULT '',
  question TEXT NOT NULL,
  answer TEXT DEFAULT '',
  added_items INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS chat_events_rest ON chat_events(restaurant_id, created_at DESC);

-- v2: prato em 3D / realidade aumentada
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_status TEXT DEFAULT 'nenhum';
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_glb_url TEXT DEFAULT '';
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_usdz_url TEXT DEFAULT '';
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_src_url TEXT DEFAULT '';
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_task_id TEXT DEFAULT '';
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_error TEXT DEFAULT '';
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_width_cm REAL DEFAULT 0;
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_dims JSONB DEFAULT '{}'::jsonb;
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_progress INTEGER DEFAULT 0;
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_published BOOLEAN DEFAULT FALSE;
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_updated_at TIMESTAMPTZ;

-- v2: métricas de uso (visualizações em 3D/AR)
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  item_id TEXT,
  session_id TEXT DEFAULT '',
  type TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS events_rest ON events(restaurant_id, created_at DESC);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS session_id TEXT DEFAULT '';

-- v3: sessões de escaneamento pelo celular (link/QR sem login, expira em 3 horas)
CREATE TABLE IF NOT EXISTS scan_sessions (
  token TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_target_dims JSONB DEFAULT '{}'::jsonb;
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_source TEXT DEFAULT '';

-- v4: pausar pedidos, forma de pagamento, chamados da mesa, limite de tentativas
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS accepting_orders BOOLEAN DEFAULT TRUE;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS pix_key TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS change_for_cents INTEGER DEFAULT 0;
CREATE TABLE IF NOT EXISTS calls (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  table_label TEXT NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'aberto',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  done_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS calls_rest ON calls(restaurant_id, status, created_at DESC);
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS rate_limits_key ON rate_limits(key, at DESC);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- v6: segurança da conta (sair de todos os aparelhos, recuperação de senha)
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ;
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS password_resets_rest ON password_resets(restaurant_id);

-- v5: inteligência de venda (sugestões, alergênicos, horários, custo, idiomas, avaliações)
ALTER TABLE items ADD COLUMN IF NOT EXISTS allergens JSONB DEFAULT '[]'::jsonb;
ALTER TABLE items ADD COLUMN IF NOT EXISTS allergens_known BOOLEAN DEFAULT FALSE;
ALTER TABLE items ADD COLUMN IF NOT EXISTS pairs JSONB DEFAULT '[]'::jsonb;
ALTER TABLE items ADD COLUMN IF NOT EXISTS promote BOOLEAN DEFAULT FALSE;
ALTER TABLE items ADD COLUMN IF NOT EXISTS substitute_id TEXT DEFAULT '';
ALTER TABLE items ADD COLUMN IF NOT EXISTS dayparts JSONB DEFAULT '[]'::jsonb;
ALTER TABLE items ADD COLUMN IF NOT EXISTS cost_cents INTEGER DEFAULT 0;
ALTER TABLE items ADD COLUMN IF NOT EXISTS translations JSONB DEFAULT '{}'::jsonb;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS translations JSONB DEFAULT '{}'::jsonb;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS via_suggestion BOOLEAN DEFAULT FALSE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS suggest_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS marketing_optin BOOLEAN DEFAULT FALSE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS lang TEXT DEFAULT 'pt';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS google_review_url TEXT DEFAULT '';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS languages JSONB DEFAULT '[]'::jsonb;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS ai_preset TEXT DEFAULT '';
ALTER TABLE calls ADD COLUMN IF NOT EXISTS reason TEXT DEFAULT '';
CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  order_id TEXT,
  stars INTEGER NOT NULL,
  comment TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS feedback_rest ON feedback(restaurant_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS feedback_order ON feedback(order_id);

-- v7: conta da mesa, fidelidade, previsão de preparo
ALTER TABLE orders ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS ready_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS done_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS orders_rest_table ON orders(restaurant_id, table_label, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_rest_phone ON orders(restaurant_id, customer_phone);
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS service_pct INTEGER DEFAULT 10;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS loyalty JSONB DEFAULT '{}'::jsonb;
CREATE TABLE IF NOT EXISTS loyalty_redemptions (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  phone TEXT NOT NULL,
  order_id TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS loyalty_rest_phone ON loyalty_redemptions(restaurant_id, phone, created_at DESC);
ALTER TABLE calls ADD COLUMN IF NOT EXISTS amount_cents INTEGER DEFAULT 0;
ALTER TABLE calls ADD COLUMN IF NOT EXISTS method TEXT DEFAULT '';

-- v8: opções e adicionais, preço promocional com horário
ALTER TABLE items ADD COLUMN IF NOT EXISTS options JSONB DEFAULT '[]'::jsonb;
ALTER TABLE items ADD COLUMN IF NOT EXISTS promo JSONB DEFAULT '{}'::jsonb;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS options TEXT DEFAULT '';

-- v9: horário de funcionamento
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS hours JSONB DEFAULT '{}'::jsonb;

-- v10: cara de cada loja (logo e capa), retirada no local, taxa por bairro, Pix com nome de quem recebe
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS logo_url TEXT DEFAULT '';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS cover_url TEXT DEFAULT '';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS pickup_enabled BOOLEAN DEFAULT FALSE;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS pickup_eta TEXT DEFAULT '';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS delivery_eta TEXT DEFAULT '';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS delivery_mode TEXT DEFAULT 'fixa';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS delivery_zones JSONB DEFAULT '[]'::jsonb;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS free_delivery_cents INTEGER DEFAULT 0;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS pix_name TEXT DEFAULT '';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS pix_city TEXT DEFAULT '';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS pay_methods JSONB DEFAULT '["pix","cartao","dinheiro"]'::jsonb;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup BOOLEAN DEFAULT FALSE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS client_key TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS address_json JSONB;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS zone TEXT DEFAULT '';
-- o mesmo envio (clique duplo, internet que caiu e voltou) nunca vira dois pedidos
CREATE UNIQUE INDEX IF NOT EXISTS orders_rest_client_key ON orders(restaurant_id, client_key) WHERE client_key <> '';

-- v11: legenda do prato, prato sem foto (escolha do dono) e símbolo de cada categoria
ALTER TABLE items ADD COLUMN IF NOT EXISTS caption TEXT DEFAULT '';
ALTER TABLE items ADD COLUMN IF NOT EXISTS photo_mode TEXT DEFAULT 'auto';
ALTER TABLE categories ADD COLUMN IF NOT EXISTS icon TEXT DEFAULT '';
-- v12: tema do cardápio do cliente (claro, escuro ou automático pelo celular)
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS menu_theme TEXT DEFAULT 'claro';

-- v13: cupons (entrega e retirada) e pedidos de 3D feitos pelo dono
CREATE TABLE IF NOT EXISTS coupons (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  kind TEXT NOT NULL,
  value INTEGER NOT NULL DEFAULT 0,
  min_order_cents INTEGER NOT NULL DEFAULT 0,
  max_uses INTEGER NOT NULL DEFAULT 0,
  once_per_customer BOOLEAN NOT NULL DEFAULT TRUE,
  expires_on DATE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS coupons_rest_code ON coupons(restaurant_id, code);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_cents INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS orders_coupon ON orders(restaurant_id, coupon_code) WHERE coupon_code <> '';
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_requested_at TIMESTAMPTZ;

-- v14: assinatura, interessados, equipe do restaurante, quantidade de hoje e registro de falhas
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS paid_until TIMESTAMPTZ;
CREATE TABLE IF NOT EXISTS plan_payments (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL,
  restaurant_name TEXT DEFAULT '',
  plan TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'aberto',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  informed_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS plan_payments_rest ON plan_payments(restaurant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS plan_payments_status ON plan_payments(status, created_at DESC);
CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  restaurant TEXT DEFAULT '',
  phone TEXT NOT NULL,
  city TEXT DEFAULT '',
  topic TEXT DEFAULT '',
  message TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'novo',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS staff (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  version INTEGER NOT NULL DEFAULT 1,
  link_hash TEXT DEFAULT '',
  link_expires_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS staff_rest ON staff(restaurant_id);
CREATE INDEX IF NOT EXISTS staff_link ON staff(link_hash) WHERE link_hash <> '';
ALTER TABLE items ADD COLUMN IF NOT EXISTS stock INTEGER;
CREATE TABLE IF NOT EXISTS app_errors (
  id TEXT PRIMARY KEY,
  path TEXT DEFAULT '',
  message TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS app_errors_at ON app_errors(created_at DESC);

-- v15: Wi-Fi da casa (aparece só para quem abre pelo QR da mesa) e meta de vendas do dia
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS wifi_name TEXT DEFAULT '';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS wifi_pass TEXT DEFAULT '';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS daily_goal_cents INTEGER DEFAULT 0;

-- v16: mesa do 3D, estilo do cardápio, dias do prato, ingredientes no 3D e reservas
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS surface TEXT DEFAULT 'madeira';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS menu_style TEXT DEFAULT 'moderno';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS booking JSONB DEFAULT '{}'::jsonb;
ALTER TABLE items ADD COLUMN IF NOT EXISTS week_days JSONB DEFAULT '[]'::jsonb;
ALTER TABLE items ADD COLUMN IF NOT EXISTS model_pins JSONB DEFAULT '[]'::jsonb;
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  people INTEGER NOT NULL DEFAULT 2,
  day DATE NOT NULL,
  hour TEXT NOT NULL,
  note TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pedida',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS bookings_rest_day ON bookings(restaurant_id, day);

-- v17: pizza meio a meio e fila de espera
ALTER TABLE categories ADD COLUMN IF NOT EXISTS half BOOLEAN DEFAULT FALSE;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS half_id TEXT DEFAULT '';
CREATE TABLE IF NOT EXISTS waitlist (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT DEFAULT '',
  people INTEGER NOT NULL DEFAULT 2,
  status TEXT NOT NULL DEFAULT 'esperando',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  called_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS waitlist_rest ON waitlist(restaurant_id, status, created_at);

-- v18: selo "veio igual ao 3D"
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS match_on BOOLEAN DEFAULT TRUE;
CREATE TABLE IF NOT EXISTS dish_checks (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  same BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (order_id, item_id)
);
CREATE INDEX IF NOT EXISTS dish_checks_item ON dish_checks(restaurant_id, item_id);

-- v19: interface do cardápio e segunda cor da marca
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS menu_ui TEXT DEFAULT '';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS brand2 TEXT DEFAULT '';

-- v2: número do pedido único por restaurante
CREATE UNIQUE INDEX IF NOT EXISTS orders_rest_number ON orders(restaurant_id, number);
`;

const g = globalThis as unknown as { __gia_db?: Promise<DB> };

/** Endereço do banco: aceita os nomes que a Vercel/Neon criam sozinhos. */
export function databaseUrl(): string {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_POSTGRES_URL ||
    process.env.STORAGE_URL ||
    process.env.NEON_DATABASE_URL ||
    ""
  );
}

async function connect(): Promise<DB> {
  let db: DB;
  const url = databaseUrl();
  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 5 });
    db = {
      query: async (sql, params) => (await pool.query(sql, params as any[])).rows,
      tx: async (fn) => {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const out = await fn({ query: async (sql, params) => (await client.query(sql, params as any[])).rows });
          await client.query("COMMIT");
          return out;
        } catch (e) {
          await client.query("ROLLBACK").catch(() => {});
          throw e;
        } finally {
          client.release();
        }
      },
      exec: async (sql) => {
        // trava para que duas instâncias não criem/alterem tabelas ao mesmo tempo
        const client = await pool.connect();
        try {
          await client.query("SELECT pg_advisory_lock(727001)");
          await client.query(sql);
        } finally {
          await client.query("SELECT pg_advisory_unlock(727001)").catch(() => {});
          client.release();
        }
      },
    };
  } else {
    if (process.env.VERCEL) {
      throw new Error("Banco de dados não configurado: ligue o Neon na aba Storage do projeto da Vercel e publique de novo.");
    }
    const { PGlite } = await import("@electric-sql/pglite");
    const fs = await import("node:fs");
    fs.mkdirSync("./.data", { recursive: true });
    const lite = new PGlite("./.data/pglite");
    db = {
      query: async (sql, params) => (await lite.query(sql, params as any[])).rows as any[],
      tx: (fn) => lite.transaction((t) => fn({ query: async (sql, params) => (await t.query(sql, params as any[])).rows as any[] })) as any,
      exec: async (sql) => {
        await lite.exec(sql);
      },
    };
  }
  await migrate(db);
  return db;
}

/**
 * Aplica a estrutura do banco só quando ela mudou. Antes, cada servidor novo da Vercel repetia todos os
 * CREATE/ALTER na primeira visita: deixava a abertura lenta e travava as tabelas de pedidos por um instante.
 */
async function migrate(db: DB) {
  const { createHash } = await import("node:crypto");
  const v = createHash("sha256").update(SCHEMA).digest("hex").slice(0, 24);
  const [row] = await db.query<{ v: string }>(`SELECT v FROM schema_meta WHERE k='schema'`).catch(() => []);
  if (row?.v === v) return;
  await db.exec(SCHEMA);
  await db.exec(`CREATE TABLE IF NOT EXISTS schema_meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)`);
  await db.query(`INSERT INTO schema_meta (k, v) VALUES ('schema', $1) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v`, [v]);
}

export function getDB(): Promise<DB> {
  if (!g.__gia_db) {
    g.__gia_db = connect().catch((e) => {
      g.__gia_db = undefined;
      throw e;
    });
  }
  return g.__gia_db;
}

export function newId() {
  return crypto.randomUUID();
}
