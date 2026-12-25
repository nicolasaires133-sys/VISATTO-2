import bcrypt from "bcryptjs";
import { getDB, newId } from "@/lib/db";
import { CASAS, type Casa } from "@/lib/demoCasas";
import { DEMO_V, demoDims, demoFile, type DemoModel } from "@/lib/demoModels";
import { PINOS } from "@/lib/pinos";

// Cria o restaurante de demonstração "Cantina da Nonna" (usado no botão "Ver demonstração" do site).
// Em produção ele é criado sozinho na primeira visita ao cardápio de exemplo, com senha aleatória
// (ninguém consegue entrar no painel dele, a não ser que DEMO_PASSWORD esteja definida na Vercel).
const MENU: [string, [string, string, number, number, string[], boolean][]][] = [
  ["Pizzas", [
    ["Pizza Margherita Grande", "Molho de tomate italiano, muçarela de búfala, manjericão fresco e azeite. 8 fatias.", 79.9, 3, ["vegetariano", "mais pedido"], true],
    ["Pizza Calabresa Grande", "Calabresa artesanal fatiada, cebola roxa, muçarela e orégano. 8 fatias.", 74.9, 3, [], false],
    ["Pizza Quatro Queijos Grande", "Muçarela, gorgonzola, parmesão e catupiry. 8 fatias.", 84.9, 3, ["vegetariano"], false],
    ["Pizza Broto Margherita", "A clássica em tamanho individual. 4 fatias.", 44.9, 1, ["vegetariano"], false],
    ["Pizza Mussarela Grande", "Muçarela, rodelas de tomate, azeitona preta e orégano. 8 fatias.", 64.9, 3, ["vegetariano"], false],
    ["Pizza Frango com Catupiry Grande", "Frango desfiado temperado, Catupiry original e orégano. 8 fatias.", 76.9, 3, ["mais pedido"], false],
    ["Pizza Frango com Bacon Grande", "Frango desfiado, bacon em cubos crocante e muçarela. 8 fatias.", 79.9, 3, [], false],
    ["Pizza Bacon com Cheddar Grande", "Muçarela, bacon crocante e fios de cheddar cremoso. 8 fatias.", 79.9, 3, [], false],
    ["Pizza Portuguesa Grande", "Presunto, ovo, cebola, ervilha, azeitona e muçarela. 8 fatias.", 76.9, 3, [], false],
    ["Pizza Pepperoni Grande", "Pepperoni fatiado, muçarela e molho de tomate. 8 fatias.", 82.9, 3, [], false],
    ["Pizza de Brigadeiro Grande", "Chocolate cremoso, granulado e brigadeiros. Pizza doce, 8 fatias.", 69.9, 3, [], false],
  ]],
  ["Hambúrgueres", [
    ["X-Burger", "Pão com gergelim, hambúrguer de 150 g e queijo cheddar derretido.", 26.9, 1, [], false],
    ["X-Salada", "Hambúrguer de 150 g, queijo, alface, tomate e maionese da casa.", 29.9, 1, ["mais pedido"], false],
    ["X-Egg", "Hambúrguer de 150 g, queijo e ovo frito com gema mole.", 30.9, 1, [], false],
    ["X-Bacon", "Hambúrguer de 150 g, queijo e tiras de bacon crocante.", 33.9, 1, [], false],
    ["X-Tudo", "Hambúrguer de 150 g, queijo, presunto, ovo, bacon, alface e tomate.", 39.9, 1, [], true],
    ["Hot Dog da Casa", "Salsicha artesanal, mostarda, ketchup e batata palha no pão macio.", 24.9, 1, [], false],
    ["Shawarma de Frango", "Pão sírio, frango grelhado, alface, tomate, pepino e cebola roxa.", 34.0, 1, [], false],
  ]],
  ["Combos", [
    ["Combo Família", "1 pizza grande salgada (qualquer sabor) + Coca-Cola 2L + 4 fatias de pudim. Serve 4 pessoas.", 129.9, 4, ["combo", "mais pedido"], false],
    ["Combo Burger", "X-Salada + batata frita crocante + refrigerante no copo.", 39.9, 1, ["combo"], false],
    ["Combo Casal", "2 massas à escolha + 2 taças do vinho tinto da casa + 1 tiramisù para dividir.", 149.0, 2, ["combo", "novidade"], false],
  ]],
  ["Pratos Brasileiros", [
    ["Prato Feito com Bife", "Arroz, feijão, bife grelhado, ovo frito, batata frita e salada.", 32.9, 1, ["mais pedido"], true],
    ["Feijoada Completa", "Feijão preto com carnes, arroz, couve, farofa e laranja.", 59.9, 2, ["mais pedido"], true],
    ["Strogonoff de Frango", "Frango em cubos no molho cremoso com cogumelos, arroz e batata palha.", 38.9, 1, [], false],
  ]],
  ["Japonesa", [
    ["Combinado de Sushi (12 peças)", "4 niguiris de salmão, 4 uramakis e 4 hossomakis, com gengibre e wasabi.", 54.9, 1, ["novidade"], true],
  ]],
  ["Massas", [
    ["Lasanha à Bolonhesa", "Massa fresca, ragu de carne cozido por 6 horas, bechamel e parmesão gratinado.", 62.0, 1, ["mais pedido"], true],
    ["Espaguete ao Pomodoro", "Molho de tomate fresco, alho, manjericão e parmesão.", 48.0, 1, ["vegetariano"], false],
    ["Nhoque da Nonna (para 2)", "Nhoque de batata artesanal com molho de tomate e muçarela gratinada. Serve bem 2 pessoas.", 89.0, 2, ["vegetariano"], false],
    ["Penne Sem Glúten ao Pesto", "Penne de arroz, pesto de manjericão e castanhas, tomate-cereja.", 54.0, 1, ["sem glúten", "vegano"], false],
  ]],
  ["Entradas", [
    ["Bruschetta Tradicional (4 un.)", "Pão italiano tostado, tomate, alho, manjericão e azeite.", 32.0, 2, ["vegano"], false],
    ["Burrata com Tomates", "Burrata cremosa, tomates confitados, pesto e torradas.", 58.0, 2, ["vegetariano"], true],
    ["Batata Frita Crocante", "Porção generosa, sequinha, com ketchup da casa.", 28.9, 2, ["vegetariano", "mais pedido"], false],
    ["Pastel de Queijo (2 un.)", "Massa fininha e crocante, bem recheado.", 21.9, 1, ["vegetariano"], false],
    ["Salada Caesar com Frango", "Alface, frango grelhado, croutons, lascas de parmesão e molho caesar.", 36.9, 1, [], false],
  ]],
  ["Sobremesas", [
    ["Tiramisù da Casa", "Mascarpone, café espresso, biscoito champagne e cacau.", 29.0, 1, [], false],
    ["Panna Cotta com Frutas Vermelhas", "Creme de baunilha com calda de frutas vermelhas.", 24.0, 1, ["sem glúten"], false],
    ["Pudim de Leite", "Pudim cremoso de leite condensado com calda de caramelo. Fatia generosa.", 22.0, 1, ["sem glúten"], false],
    ["Brownie com Sorvete", "Brownie de chocolate meio amargo, sorvete de creme e calda quente de chocolate.", 27.0, 1, [], false],
    ["Petit Gâteau", "Bolinho quente com recheio cremoso de chocolate e sorvete de creme.", 28.9, 1, ["mais pedido"], false],
    ["Açaí 500 ml", "Açaí batido com banana, morango, granola e leite condensado.", 22.0, 1, ["vegetariano"], true],
    ["Morango do Amor (3 un.)", "Morango envolto em brigadeiro branco, com casquinha crocante de caramelo.", 24.9, 1, ["novidade"], false],
    ["Donuts Sortidos (3 un.)", "Chocolate, morango e baunilha, com confeitos.", 26.9, 2, ["vegetariano"], false],
  ]],
  ["Cafeteria", [
    ["Café Espresso", "Grãos especiais, torra média, com crema densa. Acompanha biscoitinho.", 7.5, 1, ["vegetariano"], false],
    ["Cappuccino Cremoso", "Espresso, leite vaporizado e espuma cremosa. Xícara de 240 ml.", 14.9, 1, ["mais pedido", "vegetariano"], true],
    ["Pão de Queijo (6 un.)", "Assado na hora, com queijo da Canastra. Casquinha crocante e miolo macio.", 16.9, 2, ["vegetariano", "sem glúten"], false],
    ["Croissant de Manteiga", "Massa folhada fermentada por 24 horas, com manteiga de verdade.", 13.9, 1, ["vegetariano"], false],
    ["Coxinha de Frango (2 un.)", "Massa de batata, frango desfiado bem temperado e casquinha crocante.", 15.9, 1, [], false],
    ["Misto Quente", "Pão de forma na chapa, presunto e queijo derretido.", 14.9, 1, [], false],
    ["Pão na Chapa", "Pão francês dourado na manteiga.", 8.9, 1, ["vegetariano"], false],
    ["Bolo de Cenoura com Chocolate", "Fatia alta e fofinha, com cobertura de brigadeiro.", 15.9, 1, ["vegetariano"], false],
    ["Cheesecake de Frutas Vermelhas", "Base crocante, creme de queijo e calda de frutas vermelhas.", 22.9, 1, ["novidade", "vegetariano"], false],
    ["Cookies com Gotas de Chocolate (3 un.)", "Crocantes por fora, macios por dentro.", 16.9, 1, ["vegetariano"], false],
  ]],
  ["Bebidas", [
    ["Coca-Cola 2L", "Gelada.", 16.0, 4, [], false],
    ["Suco de Laranja Natural 500ml", "Feito na hora.", 12.0, 1, ["vegano"], false],
    ["Vinho Tinto da Casa (taça)", "Montepulciano d'Abruzzo.", 26.0, 1, [], false],
    ["Refrigerante no Copo 400ml", "Bem gelado, com gelo e limão.", 9.9, 1, ["vegano"], false],
    ["Caipirinha de Limão", "Cachaça artesanal, limão taiti e gelo.", 24.9, 1, ["vegano"], false],
    ["Água com gás", "Garrafa 500ml.", 6.0, 1, [], false],
  ]],
];

export const DEMO_SLUG = "cantina-da-nonna";
/** Todos os cardápios de exemplo: cantina, hamburgueria e cafeteria. */
export const DEMOS = [DEMO_SLUG, ...CASAS.map((c) => c.slug)];
export const DEMO_EMAIL = "demo@cantinadanonna.com.br";

const checked = new Map<string, Promise<unknown>>();
/** Uma vez por servidor: cria a demonstração se faltar, ou completa a de versões antigas. Quem chega junto espera a mesma criação. */
export async function ensureDemoOnce(slug: string = DEMO_SLUG) {
  let p = checked.get(slug);
  if (!p) {
    const casa = CASAS.find((c) => c.slug === slug);
    p = (casa ? createCasa(casa) : ensureDemo(true)).catch((e) => { checked.delete(slug); console.error("demonstração", slug, e?.message); });
    checked.set(slug, p);
  }
  await p;
}

/** Cria um dos outros exemplos. Ninguém entra no painel dele: a senha é aleatória e não fica guardada. */
async function createCasa(c: Casa) {
  const db = await getDB();
  const [has] = await db.query<{ id: string }>(`SELECT id FROM restaurants WHERE slug=$1`, [c.slug]);
  if (has) {
    await db.query(`UPDATE restaurants SET menu_ui=$2 WHERE id=$1 AND COALESCE(menu_ui,'')=''`, [has.id, c.ui]);
    await db.query(`UPDATE restaurants SET booking = booking || '{"fila":true}'::jsonb WHERE id=$1 AND NOT (booking ? 'fila')`, [has.id]);
    return freshModels(db, has.id);
  }
  const rid = newId(), hash = await bcrypt.hash(Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString("base64url"), 10);
  await db.tx(async (t) => {
    const made = await t.query(
      `INSERT INTO restaurants (id, slug, name, email, password_hash, address, primary_color, plan, cover_url, menu_theme, menu_style, surface, loyalty, booking, delivery_fee_cents, min_order_cents, pickup_enabled, wifi_name, wifi_pass, menu_ui)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'demo',$8,$9,$10,$11,$12::jsonb,$13::jsonb,700,3000,TRUE,'Clientes','exemplo2027',$14) ON CONFLICT DO NOTHING RETURNING id`,
      [rid, c.slug, c.nome, `demo-${c.slug}@visatto.invalid`, hash, c.endereco, c.cor, c.capa, c.tema, c.estilo, c.mesa, JSON.stringify({ on: true, goal: 8, min_cents: 2000, reward: c.premio }), JSON.stringify(RESERVA), c.ui]
    );
    if (!made.length) return; // outra máquina criou primeiro
    const ids = new Map<string, string>();
    let pos = 0;
    for (const [ci, [cat, icon, pratos]] of c.menu.entries()) {
      const cid = newId();
      await t.query(`INSERT INTO categories (id, restaurant_id, name, position, icon) VALUES ($1,$2,$3,$4,$5)`, [cid, rid, cat, ci, icon]);
      for (const x of pratos) {
        const id = newId(), dims = x.m ? demoDims(x.m) : null;
        ids.set(x.n, id);
        await t.query(
          `INSERT INTO items (id, restaurant_id, category_id, name, description, price_cents, serves, tags, featured, position, caption, allergens, allergens_known, promote, dayparts, options, promo,
                              model_status, model_published, model_glb_url, model_usdz_url, model_width_cm, model_dims, model_progress, image, model_pins)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12::jsonb,TRUE,$13,$14::jsonb,$15::jsonb,$16::jsonb,$17,$18,$19,$20,$21,$22::jsonb,$23,$24,$25::jsonb)`,
          [id, rid, cid, x.n, x.d, Math.round(x.p * 100), x.s ?? 1, JSON.stringify(x.tags ?? []), Boolean(x.top), pos++, x.cap ?? "", JSON.stringify(x.al ?? []), Boolean(x.mais), JSON.stringify(x.hora ?? []), JSON.stringify(x.opt ?? []),
            JSON.stringify(x.promo ? { price_cents: Math.round(x.promo * 100), days: [], from: "", to: "" } : {}), x.m ? "pronto" : "nenhum", Boolean(x.m), x.m ? demoFile(x.m, "glb") : "", x.m ? demoFile(x.m, "usdz") : "", dims?.w ?? 0, JSON.stringify(dims ?? {}), x.m ? 100 : 0, x.m ? demoFile(x.m, "jpg") : "", JSON.stringify((x.m && PINOS[x.m]) || [])]
        );
      }
    }
    for (const x of c.menu.flatMap((m) => m[2])) if (x.com?.length) await t.query(`UPDATE items SET pairs=$2::jsonb WHERE id=$1`, [ids.get(x.n), JSON.stringify(x.com.map((n) => ids.get(n)).filter(Boolean))]);
  });
}
const RESERVA = { on: true, max: 10, antes: 2, aviso: "Seguramos a mesa por 15 minutos.", fila: true };

let running: Promise<{ created: boolean; password: string | null }> | null = null;

/** Cria a demonstração se ainda não existir. Devolve a senha só quando acabou de criar. */
export function ensureDemo(randomPassword = false) {
  if (!running) running = create(randomPassword).finally(() => (running = null));
  return running;
}

async function create(randomPassword: boolean): Promise<{ created: boolean; password: string | null }> {
  const db = await getDB();
  const exists = await db.query(`SELECT id FROM restaurants WHERE slug = 'cantina-da-nonna'`);
  if (exists.length) {
    // demonstração criada antes da inteligência de venda: completa uma vez
    const [k] = await db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM items WHERE restaurant_id=$1 AND allergens_known`, [exists[0].id]);
    await ensureItems(db, exists[0].id);
    await applySell(db, exists[0].id, Boolean(k?.n)); // pratos novos (pizzas e hambúrgueres) ganham combinações e alergênicos
    await applyLoyalty(db, exists[0].id);
    await applyOptions(db, exists[0].id);
    await applyExtras(db, exists[0].id);
    await applyModels(db, exists[0].id, true);
    await freshModels(db, exists[0].id);
    return { created: false, password: null };
  }

  const rid = newId();
  const email = DEMO_EMAIL;
  const password =
    process.env.DEMO_PASSWORD || (randomPassword ? Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString("base64url") : "demo1234");
  await db.query(
    `INSERT INTO restaurants (id, slug, name, email, password_hash, whatsapp, address, primary_color, delivery_fee_cents,
                              min_order_cents, ai_name, ai_tone, ai_instructions, plan)
     VALUES ($1,'cantina-da-nonna','Cantina da Nonna',$2,$3,'11999990000','Rua dos Italianos, 120 • Bixiga, São Paulo','#C0392B',700,4000,
             'Nonna Bot','acolhedor, como em casa de vó',$4,'demo')`,
    [
      rid,
      email,
      await bcrypt.hash(password, 10),
      "Sempre que fizer sentido, ofereça o Tiramisù da casa como sobremesa. A pizza grande tem 8 fatias e serve bem 3 pessoas. Às terças o vinho da casa tem 20% de desconto no salão.",
    ]
  );
  let cpos = 0;
  let ipos = 0;
  for (const [cat, items] of MENU) {
    const cid = newId();
    await db.query(`INSERT INTO categories (id, restaurant_id, name, position) VALUES ($1,$2,$3,$4)`, [cid, rid, cat, cpos++]);
    for (const [name, description, price, serves, tags, featured] of items) {
      await db.query(
        `INSERT INTO items (id, restaurant_id, category_id, name, description, price_cents, serves, tags, featured, position)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10)`,
        [newId(), rid, cid, name, description, Math.round(price * 100), serves, JSON.stringify(tags), featured, ipos++]
      );
    }
  }
  await applyModels(db, rid, false);
  await freshModels(db, rid);
  await applySell(db, rid);
  await applyLoyalty(db, rid);
  await applyOptions(db, rid);
  await applyExtras(db, rid);
  return { created: true, password };
}

// Pratos com 3D: nome no cardápio e arquivo em /public/demo (medidas em demoDims.json, tiradas dos próprios arquivos)
const MODELS: [string, DemoModel][] = [
  ["Pizza Calabresa Grande", "pizza"],
  ["Pizza Margherita Grande", "pizza-margherita"],
  ["Pizza Quatro Queijos Grande", "pizza-quatro-queijos"],
  ["Pizza Broto Margherita", "pizza-broto"],
  ["Pizza Mussarela Grande", "pizza-mussarela"],
  ["Pizza Frango com Catupiry Grande", "pizza-frango-catupiry"],
  ["Pizza Frango com Bacon Grande", "pizza-frango-bacon"],
  ["Pizza Bacon com Cheddar Grande", "pizza-bacon-cheddar"],
  ["Pizza Portuguesa Grande", "pizza-portuguesa"],
  ["Pizza Pepperoni Grande", "pizza-pepperoni"],
  ["Pizza de Brigadeiro Grande", "pizza-brigadeiro"],
  ["X-Burger", "burger-x-burger"],
  ["X-Salada", "burger-x-salada"],
  ["X-Egg", "burger-x-egg"],
  ["X-Bacon", "burger-x-bacon"],
  ["X-Tudo", "burger-x-tudo"],
  ["Lasanha à Bolonhesa", "lasanha"],
  ["Tiramisù da Casa", "tiramisu"],
  ["Panna Cotta com Frutas Vermelhas", "pannacotta"],
  ["Pudim de Leite", "pudim"],
  ["Brownie com Sorvete", "brownie"],
  ["Café Espresso", "cafe-espresso"],
  ["Cappuccino Cremoso", "cappuccino"],
  ["Pão de Queijo (6 un.)", "pao-de-queijo"],
  ["Croissant de Manteiga", "croissant"],
  ["Coxinha de Frango (2 un.)", "coxinha"],
  ["Misto Quente", "misto-quente"],
  ["Pão na Chapa", "pao-na-chapa"],
  ["Bolo de Cenoura com Chocolate", "bolo-cenoura"],
  ["Cheesecake de Frutas Vermelhas", "cheesecake"],
  ["Cookies com Gotas de Chocolate (3 un.)", "cookies"],
  ["Hot Dog da Casa", "hot-dog"],
  ["Shawarma de Frango", "shawarma"],
  ["Combo Burger", "combo-burger"],
  ["Prato Feito com Bife", "prato-feito"],
  ["Feijoada Completa", "feijoada"],
  ["Strogonoff de Frango", "strogonoff"],
  ["Combinado de Sushi (12 peças)", "sushi"],
  ["Espaguete ao Pomodoro", "espaguete"],
  ["Nhoque da Nonna (para 2)", "nhoque"],
  ["Penne Sem Glúten ao Pesto", "penne-pesto"],
  ["Bruschetta Tradicional (4 un.)", "bruschetta"],
  ["Burrata com Tomates", "burrata"],
  ["Batata Frita Crocante", "batata-frita"],
  ["Pastel de Queijo (2 un.)", "pastel"],
  ["Salada Caesar com Frango", "salada-caesar"],
  ["Petit Gâteau", "petit-gateau"],
  ["Açaí 500 ml", "acai"],
  ["Morango do Amor (3 un.)", "morango-do-amor"],
  ["Donuts Sortidos (3 un.)", "donuts"],
  ["Suco de Laranja Natural 500ml", "suco-laranja"],
  ["Vinho Tinto da Casa (taça)", "vinho"],
  ["Refrigerante no Copo 400ml", "refrigerante"],
  ["Caipirinha de Limão", "caipirinha"],
];

/** Demonstração antiga: acrescenta os pratos novos do cardápio que ainda não existem nela. */
async function ensureItems(db: Awaited<ReturnType<typeof getDB>>, rid: string) {
  for (const [ci, [cat, items]] of MENU.entries()) {
    let [c] = await db.query<{ id: string }>(`SELECT id FROM categories WHERE restaurant_id=$1 AND name=$2`, [rid, cat]);
    if (!c) {
      // categoria nova (ex.: Hambúrgueres): entra na mesma posição do cardápio de exemplo
      await db.query(`UPDATE categories SET position = position + 1 WHERE restaurant_id=$1 AND position >= $2`, [rid, ci]);
      c = { id: newId() };
      await db.query(`INSERT INTO categories (id, restaurant_id, name, position) VALUES ($1,$2,$3,$4)`, [c.id, rid, cat, ci]);
    }
    for (const [name, description, price, serves, tags, featured] of items) {
      const [has] = await db.query(`SELECT 1 FROM items WHERE restaurant_id=$1 AND name=$2`, [rid, name]);
      if (has) continue;
      const [mx] = await db.query<{ p: number }>(`SELECT COALESCE(MAX(position),0)::int AS p FROM items WHERE restaurant_id=$1 AND category_id=$2`, [rid, c.id]);
      await db.query(
        `INSERT INTO items (id, restaurant_id, category_id, name, description, price_cents, serves, tags, featured, position)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10)`,
        [newId(), rid, c.id, name, description, Math.round(price * 100), serves, JSON.stringify(tags), featured, (mx?.p ?? 0) + 1]
      );
    }
  }
}
/** Põe os modelos 3D nos pratos. onlyMissing: só nos pratos que ainda não têm 3D (demonstração antiga). */
async function applyModels(db: Awaited<ReturnType<typeof getDB>>, rid: string, onlyMissing: boolean) {
  for (const [name, file] of MODELS) {
    const dims = demoDims(file), width = dims.w;
    await db.query(
      `UPDATE items SET model_status='pronto', model_published=TRUE, model_glb_url=$3, model_usdz_url=$4, model_width_cm=$5,
              model_dims=$6::jsonb, model_progress=100, image=$7, model_updated_at=NOW()
        WHERE restaurant_id=$1 AND name=$2 ${onlyMissing ? "AND (model_glb_url IS NULL OR model_glb_url='')" : ""}`,
      [rid, name, `/demo/${file}.glb?v=${DEMO_V}`, `/demo/${file}.usdz?v=${DEMO_V}`, width, JSON.stringify(dims), `/demo/${file}.jpg?v=${DEMO_V}`]
    );
  }
}
/** Arquivo novo do 3D (?v=), medidas e ingredientes marcados, em qualquer exemplo. */
async function freshModels(db: Awaited<ReturnType<typeof getDB>>, rid: string) {
  for (const [, file] of MODELS) {
    const dims = demoDims(file), width = dims.w;
    // versão nova do arquivo (?v=) para o celular não mostrar o modelo antigo guardado
    await db.query(
      `UPDATE items SET model_dims=$2::jsonb, model_width_cm=$3, model_glb_url=$5, model_usdz_url=$6, image=$7
        WHERE restaurant_id=$1 AND (model_glb_url=$4 OR model_glb_url LIKE $4 || '?v=%')`,
      [rid, JSON.stringify(dims), width, `/demo/${file}.glb`, `/demo/${file}.glb?v=${DEMO_V}`, `/demo/${file}.usdz?v=${DEMO_V}`, `/demo/${file}.jpg?v=${DEMO_V}`]
    );
    if (PINOS[file])
      await db.query(`UPDATE items SET model_pins=$2::jsonb WHERE restaurant_id=$1 AND model_glb_url=$3 AND COALESCE(model_pins,'[]'::jsonb)='[]'::jsonb`, [rid, JSON.stringify(PINOS[file]), `/demo/${file}.glb?v=${DEMO_V}`]);
  }
}

/** Opções, adicionais e promoções de exemplo (só em pratos que ainda não têm nada disso). */
async function applyOptions(db: Awaited<ReturnType<typeof getDB>>, rid: string) {
  const list: [string, unknown[], unknown][] = [
    ["Pizza Calabresa Grande", [{ id: "borda", name: "Borda recheada", min: 0, max: 1, choices: [{ id: "cat", name: "Catupiry", price_cents: 1200 }, { id: "ched", name: "Cheddar", price_cents: 1200 }] }], {}],
    ["Pizza Margherita Grande", [{ id: "borda", name: "Borda recheada", min: 0, max: 1, choices: [{ id: "cat", name: "Catupiry", price_cents: 1200 }, { id: "ched", name: "Cheddar", price_cents: 1200 }] }], {}],
    ["Espaguete ao Pomodoro", [
      { id: "massa", name: "Massa", min: 1, max: 1, choices: [{ id: "esp", name: "Espaguete", price_cents: 0 }, { id: "pen", name: "Penne", price_cents: 0 }, { id: "tal", name: "Talharim fresco", price_cents: 600 }] },
      { id: "add", name: "Adicionais", min: 0, max: 2, choices: [{ id: "parm", name: "Parmesão extra", price_cents: 500 }, { id: "bac", name: "Bacon crocante", price_cents: 700 }, { id: "alm", name: "Almôndegas (3 un.)", price_cents: 1400 }] },
    ], {}],
    ["Bruschetta Tradicional (4 un.)", [], { price_cents: 2790, days: [], from: "", to: "" }],
    ["Pizza Pepperoni Grande", [], { price_cents: 6990, days: [], from: "", to: "" }],
    ["X-Bacon", [], { price_cents: 2990, days: [], from: "", to: "" }],
    ["Combo Burger", [], { price_cents: 3490, days: [], from: "", to: "" }],
    ["Pizza Frango com Catupiry Grande", [], { price_cents: 6990, days: [], from: "", to: "" }],
    ["Vinho Tinto da Casa (taça)", [], { price_cents: 1900, days: [1, 2, 3, 4, 5], from: "17:00", to: "20:00" }],
  ];
  for (const [n, options, promo] of list) {
    await db.query(
      `UPDATE items SET options = CASE WHEN options IS NULL OR options='[]'::jsonb THEN $3::jsonb ELSE options END,
                        promo = CASE WHEN promo IS NULL OR promo='{}'::jsonb THEN $4::jsonb ELSE promo END
        WHERE restaurant_id=$1 AND name=$2`,
      [rid, n, JSON.stringify(options), JSON.stringify(promo)]
    );
  }
}

/** Legendas, etiquetas e um prato "sem foto" no exemplo (só onde o dono ainda não mexeu). */
async function applyExtras(db: Awaited<ReturnType<typeof getDB>>, rid: string) {
  await db.query(`UPDATE restaurants SET menu_ui='marca', brand2=CASE WHEN brand2='' THEN '#e9b44c' ELSE brand2 END WHERE id=$1 AND COALESCE(menu_ui,'')=''`, [rid]);
  const captions: [string, string][] = [
    ["Pizza Margherita Grande", "A clássica italiana · massa de fermentação natural"],
    ["Pizza Calabresa Grande", "Calabresa artesanal defumada aqui na casa"],
    ["Pizza Quatro Queijos Grande", "Para quem ama queijo · bem cremosa"],
    ["Pizza Frango com Catupiry Grande", "A queridinha do Brasil · Catupiry original"],
    ["Pizza Pepperoni Grande", "Levemente picante · pepperoni importado"],
    ["Pizza Bacon com Cheddar Grande", "Novidade · cheddar cremoso por cima"],
    ["Pizza Portuguesa Grande", "Receita tradicional, bem recheada"],
    ["Pizza de Brigadeiro Grande", "Pizza doce · perfeita para dividir"],
    ["X-Tudo", "O mais completo da casa · 150 g de carne"],
    ["X-Salada", "Leve e fresquinho"],
    ["X-Bacon", "Bacon crocante de verdade"],
    ["Combo Família", "Economize R$ 25 · serve 4 pessoas"],
    ["Combo Burger", "Lanche + batata + bebida"],
    ["Combo Casal", "Jantar a dois completo"],
    ["Lasanha à Bolonhesa", "Receita da nonna · ragu cozido por 6 horas"],
    ["Nhoque da Nonna (para 2)", "Feito à mão todos os dias · serve 2"],
    ["Burrata com Tomates", "Para abrir o apetite · serve 2"],
    ["Tiramisù da Casa", "O doce mais pedido da casa"],
    ["Pudim de Leite", "Lisinho, sem furinhos"],
    ["Suco de Laranja Natural 500ml", "Espremido na hora"],
    ["Cappuccino Cremoso", "O preferido da tarde · bem cremoso"],
    ["Pão de Queijo (6 un.)", "Sai quentinho do forno"],
    ["Bolo de Cenoura com Chocolate", "Igual ao da vó"],
    ["Cheesecake de Frutas Vermelhas", "Novidade da casa"],
    ["Prato Feito com Bife", "O almoço de todo dia · sai rapidinho"],
    ["Feijoada Completa", "Servida na cumbuca · serve 2"],
    ["Combinado de Sushi (12 peças)", "Salmão fresco, montado na hora"],
    ["Morango do Amor (3 un.)", "O doce que virou febre"],
    ["Petit Gâteau", "Recheio que escorre"],
    ["Batata Frita Crocante", "Para dividir (ou não)"],
  ];
  for (const [n, c] of captions)
    await db.query(`UPDATE items SET caption=$3 WHERE restaurant_id=$1 AND name=$2 AND COALESCE(caption,'')=''`, [rid, n, c]);
  const tags: [string, string[]][] = [["Pizza Pepperoni Grande", ["picante"]], ["Pizza Bacon com Cheddar Grande", ["novidade"]]];
  for (const [n, t] of tags)
    await db.query(`UPDATE items SET tags=$3::jsonb WHERE restaurant_id=$1 AND name=$2 AND (tags IS NULL OR tags='[]'::jsonb)`, [rid, n, JSON.stringify(t)]);
  // o exemplo não fala em centímetros (medida fica só no painel)
  await db.query(`UPDATE items SET description = regexp_replace(description, '\\s*\\d+ cm, ', ' ', 'g') WHERE restaurant_id=$1 AND description ~ '\\d+ cm, '`, [rid]);
  // capa da mesa posta e Wi-Fi do exemplo (a rede e a senha não existem)
  await db.query(`UPDATE restaurants SET cover_url='/demo/capa.jpg' WHERE id=$1 AND COALESCE(cover_url,'')=''`, [rid]);
  await db.query(`UPDATE restaurants SET booking=$2::jsonb WHERE id=$1 AND COALESCE(booking,'{}'::jsonb)='{}'::jsonb`, [rid, JSON.stringify(RESERVA)]);
  // exemplo criado antes da fila de espera e do meio a meio
  await db.query(`UPDATE restaurants SET booking = booking || '{"fila":true}'::jsonb WHERE id=$1 AND NOT (booking ? 'fila')`, [rid]);
  await db.query(`UPDATE categories SET half=TRUE WHERE restaurant_id=$1 AND name='Pizzas'`, [rid]);
  await db.query(`UPDATE restaurants SET wifi_name='Cantina Clientes', wifi_pass='nonna2026' WHERE id=$1 AND COALESCE(wifi_name,'')=''`, [rid]);
  await db.query(`UPDATE items SET description='X-Salada + batata frita crocante + refrigerante no copo.' WHERE restaurant_id=$1 AND name='Combo Burger' AND description LIKE '%refrigerante lata.'`, [rid]);
  // exemplo de prato que o dono preferiu deixar sem foto (só o texto)
  await db.query(`UPDATE items SET photo_mode='none' WHERE restaurant_id=$1 AND name='Água com gás' AND COALESCE(photo_mode,'auto')='auto' AND COALESCE(image,'')=''`, [rid]);
}

/** Combinações, alergênicos, horários e custo dos pratos da demonstração. */
/** Cartão fidelidade ligado no exemplo, para quem visita ver como fica (só se o dono ainda não mexeu). */
async function applyLoyalty(db: Awaited<ReturnType<typeof getDB>>, rid: string) {
  await db.query(
    `UPDATE restaurants SET loyalty=$2::jsonb WHERE id=$1 AND (loyalty IS NULL OR loyalty='{}'::jsonb)`,
    [rid, JSON.stringify({ on: true, goal: 8, min_cents: 3000, reward: "uma sobremesa da casa" })]
  );
}

async function applySell(db: Awaited<ReturnType<typeof getDB>>, rid: string, onlyNew = false) {
  const ids = new Map((await db.query<{ id: string; name: string }>(`SELECT id, name FROM items WHERE restaurant_id=$1`, [rid])).map((r) => [r.name, r.id]));
  const id = (n: string) => ids.get(n) ?? "";
  const sell: [string, { allergens: string[]; pairs?: string[]; promote?: boolean; dayparts?: string[]; cost: number; sub?: string }][] = [
    ["Pizza Margherita Grande", { allergens: ["gluten", "leite"], pairs: ["Coca-Cola 2L", "Tiramisù da Casa"], dayparts: ["noite"], cost: 22 }],
    ["Pizza Calabresa Grande", { allergens: ["gluten", "leite"], pairs: ["Coca-Cola 2L", "Tiramisù da Casa"], dayparts: ["noite"], cost: 21 }],
    ["Pizza Quatro Queijos Grande", { allergens: ["gluten", "leite"], pairs: ["Vinho Tinto da Casa (taça)"], cost: 27, sub: "Pizza Margherita Grande" }],
    ["Pizza Broto Margherita", { allergens: ["gluten", "leite"], pairs: ["Suco de Laranja Natural 500ml"], cost: 12 }],
    ["Pizza Mussarela Grande", { allergens: ["gluten", "leite"], pairs: ["Coca-Cola 2L"], dayparts: ["noite"], cost: 18 }],
    ["Pizza Frango com Catupiry Grande", { allergens: ["gluten", "leite"], pairs: ["Coca-Cola 2L", "Pizza de Brigadeiro Grande"], dayparts: ["noite"], cost: 22 }],
    ["Pizza Frango com Bacon Grande", { allergens: ["gluten", "leite"], pairs: ["Coca-Cola 2L"], dayparts: ["noite"], cost: 24 }],
    ["Pizza Bacon com Cheddar Grande", { allergens: ["gluten", "leite"], pairs: ["Coca-Cola 2L"], dayparts: ["noite"], cost: 24 }],
    ["Pizza Portuguesa Grande", { allergens: ["gluten", "leite", "ovo"], pairs: ["Coca-Cola 2L"], dayparts: ["noite"], cost: 22 }],
    ["Pizza Pepperoni Grande", { allergens: ["gluten", "leite"], pairs: ["Coca-Cola 2L"], dayparts: ["noite"], cost: 26 }],
    ["Pizza de Brigadeiro Grande", { allergens: ["gluten", "leite"], cost: 19 }],
    ["X-Burger", { allergens: ["gluten", "leite", "gergelim"], pairs: ["Coca-Cola 2L"], cost: 9 }],
    ["X-Salada", { allergens: ["gluten", "leite", "ovo", "gergelim"], pairs: ["Coca-Cola 2L"], cost: 10 }],
    ["X-Egg", { allergens: ["gluten", "leite", "ovo", "gergelim"], pairs: ["Coca-Cola 2L"], cost: 10 }],
    ["X-Bacon", { allergens: ["gluten", "leite", "gergelim"], pairs: ["Coca-Cola 2L"], cost: 12 }],
    ["X-Tudo", { allergens: ["gluten", "leite", "ovo", "gergelim"], pairs: ["Coca-Cola 2L", "Brownie com Sorvete"], cost: 15, promote: true }],
    ["Combo Família", { allergens: ["gluten", "leite", "ovo"], cost: 45, promote: true }],
    ["Combo Burger", { allergens: ["gluten", "leite", "ovo", "gergelim"], cost: 14 }],
    ["Combo Casal", { allergens: ["gluten", "leite", "ovo"], cost: 52 }],
    ["Lasanha à Bolonhesa", { allergens: ["gluten", "leite", "ovo"], pairs: ["Vinho Tinto da Casa (taça)", "Panna Cotta com Frutas Vermelhas"], dayparts: ["almoco"], cost: 17, promote: true }],
    ["Espaguete ao Pomodoro", { allergens: ["gluten", "leite"], dayparts: ["almoco"], cost: 9 }],
    ["Nhoque da Nonna (para 2)", { allergens: ["gluten", "leite", "ovo"], pairs: ["Burrata com Tomates"], cost: 20 }],
    ["Penne Sem Glúten ao Pesto", { allergens: ["castanhas"], dayparts: ["almoco"], cost: 15 }],
    ["Bruschetta Tradicional (4 un.)", { allergens: ["gluten"], cost: 7 }],
    ["Burrata com Tomates", { allergens: ["leite", "castanhas", "gluten"], pairs: ["Vinho Tinto da Casa (taça)"], cost: 24, promote: true }],
    ["Tiramisù da Casa", { allergens: ["gluten", "leite", "ovo"], cost: 7, promote: true }],
    ["Panna Cotta com Frutas Vermelhas", { allergens: ["leite"], cost: 6 }],
    ["Pudim de Leite", { allergens: ["leite", "ovo"], cost: 5 }],
    ["Brownie com Sorvete", { allergens: ["gluten", "leite", "ovo"], cost: 8 }],
    ["Café Espresso", { allergens: ["gluten"], pairs: ["Pão de Queijo (6 un.)", "Bolo de Cenoura com Chocolate"], cost: 1.8 }],
    ["Cappuccino Cremoso", { allergens: ["leite", "gluten"], pairs: ["Croissant de Manteiga", "Cheesecake de Frutas Vermelhas"], cost: 3.6, promote: true }],
    ["Pão de Queijo (6 un.)", { allergens: ["leite", "ovo"], pairs: ["Café Espresso"], cost: 4.5 }],
    ["Croissant de Manteiga", { allergens: ["gluten", "leite", "ovo"], pairs: ["Cappuccino Cremoso"], cost: 4 }],
    ["Coxinha de Frango (2 un.)", { allergens: ["gluten", "leite", "ovo"], pairs: ["Suco de Laranja Natural 500ml"], cost: 4.6 }],
    ["Misto Quente", { allergens: ["gluten", "leite"], pairs: ["Suco de Laranja Natural 500ml"], cost: 4.4 }],
    ["Pão na Chapa", { allergens: ["gluten", "leite"], pairs: ["Café Espresso"], cost: 1.7 }],
    ["Bolo de Cenoura com Chocolate", { allergens: ["gluten", "leite", "ovo"], pairs: ["Café Espresso"], cost: 4 }],
    ["Cheesecake de Frutas Vermelhas", { allergens: ["gluten", "leite", "ovo"], pairs: ["Cappuccino Cremoso"], cost: 7 }],
    ["Cookies com Gotas de Chocolate (3 un.)", { allergens: ["gluten", "leite", "ovo"], pairs: ["Cappuccino Cremoso"], cost: 4.2 }],
    ["Coca-Cola 2L", { allergens: [], cost: 7 }],
    ["Hot Dog da Casa", { allergens: ["gluten", "leite", "soja"], pairs: ["Refrigerante no Copo 400ml", "Batata Frita Crocante"], cost: 7 }],
    ["Shawarma de Frango", { allergens: ["gluten"], pairs: ["Refrigerante no Copo 400ml"], cost: 10 }],
    ["Prato Feito com Bife", { allergens: ["ovo"], pairs: ["Suco de Laranja Natural 500ml", "Pudim de Leite"], dayparts: ["almoco"], cost: 11 }],
    ["Feijoada Completa", { allergens: ["gluten", "soja"], pairs: ["Caipirinha de Limão"], dayparts: ["almoco"], cost: 21, promote: true }],
    ["Strogonoff de Frango", { allergens: ["leite", "gluten"], pairs: ["Refrigerante no Copo 400ml"], dayparts: ["almoco"], cost: 12 }],
    ["Combinado de Sushi (12 peças)", { allergens: ["peixe", "soja", "gergelim", "leite", "gluten"], dayparts: ["noite"], cost: 20 }],
    ["Batata Frita Crocante", { allergens: [], pairs: ["X-Tudo", "Refrigerante no Copo 400ml"], cost: 7, promote: true }],
    ["Pastel de Queijo (2 un.)", { allergens: ["gluten", "leite"], pairs: ["Refrigerante no Copo 400ml"], cost: 5 }],
    ["Salada Caesar com Frango", { allergens: ["gluten", "leite", "ovo", "peixe"], dayparts: ["almoco"], cost: 12 }],
    ["Petit Gâteau", { allergens: ["gluten", "leite", "ovo"], cost: 8, promote: true }],
    ["Açaí 500 ml", { allergens: ["leite", "gluten"], cost: 8 }],
    ["Morango do Amor (3 un.)", { allergens: ["leite"], cost: 8 }],
    ["Donuts Sortidos (3 un.)", { allergens: ["gluten", "leite", "ovo", "soja"], pairs: ["Cappuccino Cremoso"], cost: 7 }],
    ["Refrigerante no Copo 400ml", { allergens: [], cost: 2 }],
    ["Caipirinha de Limão", { allergens: [], dayparts: ["noite"], cost: 5 }],
    ["Suco de Laranja Natural 500ml", { allergens: [], dayparts: ["almoco"], cost: 3 }],
    ["Vinho Tinto da Casa (taça)", { allergens: [], dayparts: ["noite"], cost: 8 }],
    ["Água com gás", { allergens: [], cost: 1.5 }],
  ];
  for (const [n, v] of sell) {
    if (!id(n)) continue;
    await db.query(
      `UPDATE items SET allergens=$2::jsonb, allergens_known=TRUE, pairs=$3::jsonb, promote=$4, dayparts=$5::jsonb, cost_cents=$6, substitute_id=$7 WHERE id=$1${onlyNew ? " AND NOT allergens_known" : ""}`,
      [id(n), JSON.stringify(v.allergens), JSON.stringify((v.pairs ?? []).map(id).filter(Boolean)), Boolean(v.promote), JSON.stringify(v.dayparts ?? []), Math.round(v.cost * 100), v.sub ? id(v.sub) : ""]
    );
  }
}
