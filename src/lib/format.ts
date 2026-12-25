export const BRAND = "Visatto";
export const TAGLINE = "Veja o prato na sua mesa antes de pedir";

export function brl(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export const STATUS_LABEL: Record<string, string> = {
  novo: "Novo",
  preparo: "Em preparo",
  pronto: "Pronto",
  saiu: "Saiu para entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const TAG_OPTIONS = [
  "combo",
  "vegano",
  "vegetariano",
  "sem glúten",
  "sem lactose",
  "picante",
  "mais pedido",
  "novidade",
  "fit",
  "kids",
];

export type MenuItem = {
  id: string;
  category_id: string | null;
  name: string;
  description: string;
  price_cents: number;
  image: string;
  serves: number;
  tags: string[];
  available: boolean;
  featured: boolean;
  position: number;
  model_status?: ModelStatus;
  model_glb_url?: string;
  model_usdz_url?: string;
  model_width_cm?: number;
  model_dims?: { w: number; d: number; h: number } | null;
  model_progress?: number;
  model_published?: boolean;
  model_error?: string;
  allergens?: string[];
  allergens_known?: boolean;
  pairs?: string[];
  promote?: boolean;
  substitute_id?: string;
  dayparts?: string[];
  cost_cents?: number;
  translations?: import("./sell").Translations;
  /** opções e adicionais (tamanho, ponto, adicionais...) */
  options?: import("./options").OptionGroup[];
  /** preço promocional, com dias e horário opcionais */
  promo?: import("./options").Promo;
  /** legenda curta que aparece logo abaixo do nome (ex.: "Receita da nonna · serve 2") */
  caption?: string;
  /** "auto": foto ou, sem foto, um desenho do prato; "none": o dono prefere sem foto */
  photo_mode?: "auto" | "none";
  /** dias em que o prato é servido (0 = domingo); vazio: todos */
  week_days?: number[];
  /** hoje não é dia deste prato */
  off_day?: boolean;
  /** ingredientes marcados no 3D */
  model_pins?: import("./pinos").Pino[];
  /** quantidade de hoje (null: não controla) */
  stock?: number | null;
  /** quantos restam, quando está acabando */
  left?: number | null;
};

/** nenhum → gerando (IA) → processando → revisar (dono confere) → pronto | erro */
export type ModelStatus = "nenhum" | "gerando" | "processando" | "revisar" | "pronto" | "erro";

/** Item como o cliente recebe (sem dados internos). */
export type PublicItem = Omit<MenuItem, `model_${string}` | "cost_cents"> & {
  model: { glb: string; usdz: string; dims: { w: number; d: number; h: number } | null; pins?: import("./pinos").Pino[] } | null;
  /** pratos que os clientes mais pedem junto com este (calculado dos pedidos) */
  bought?: string[];
  /** pratos com 3D de outro tamanho, para comparar lado a lado */
  sizes?: string[];
  /** "veio igual ao 3D", com 10 respostas ou mais */
  match?: { pct: number; n: number } | null;
  /** um dos mais pedidos do restaurante nos últimos 30 dias */
  popular?: boolean;
};

export type Category = { id: string; name: string; position: number; translations?: import("./sell").Translations; icon?: string; /** aceita pizza meio a meio */ half?: boolean };

export type PublicRestaurant = {
  slug: string;
  name: string;
  primary_color: string;
  whatsapp: string;
  address: string;
  delivery_enabled: boolean;
  dine_in_enabled: boolean;
  delivery_fee_cents: number;
  min_order_cents: number;
  ai_name: string;
  accepting_orders?: boolean;
  pix_key?: string;
  google_review_url?: string;
  languages?: string[];
  service_pct?: number;
  loyalty?: import("./loyalty").Loyalty;
  hours?: import("./hours").Hours;
  logo_url?: string;
  cover_url?: string;
  pickup_enabled?: boolean;
  pickup_eta?: string;
  delivery_eta?: string;
  delivery_mode?: import("./delivery").DeliveryMode;
  delivery_zones?: import("./delivery").Zone[];
  /** a loja tem cupom valendo: mostra o campo na sacola */
  has_coupons?: boolean;
  free_delivery_cents?: number;
  pix_name?: string;
  pix_city?: string;
  pay_methods?: import("./delivery").PayMethod[];
  /** aparência do cardápio do cliente */
  menu_theme?: "claro" | "escuro" | "auto";
  /** letra do cardápio e mesa que aparece embaixo do prato em 3D */
  menu_style?: "moderno" | "elegante" | "divertido";
  surface?: import("./superficie").Superficie;
  menu_ui?: import("./interfaces").InterfaceId;
  /** segunda cor da marca, tirada da logo */
  brand2?: string;
  booking?: import("./reservas").Reserva;
};

/** "Mesa 5", "Mesa 5 · Ana" ou "Totem · Ana". */
export const mesaNome = (o: { table_label: string; customer_name?: string }) => `${/^totem/i.test(o.table_label) ? "" : "Mesa "}${o.table_label}${o.customer_name ? ` · ${o.customer_name}` : ""}`;

export const PAYMENT_LABEL: Record<string, string> = { pix: "Pix", cartao: "Cartão na entrega", dinheiro: "Dinheiro" };

export type CustomerAddress = import("./delivery").Address;

export type CartLine = { itemId: string; qty: number; notes: string; viaAi: boolean; viaSuggest?: boolean; opts?: import("./options").Picks; /** a outra metade, na pizza meio a meio */ half?: string };

export type WaiterAction =
  | { type: "add"; itemId: string; qty: number; notes?: string }
  | { type: "remove"; itemId: string }
  | { type: "show"; itemIds: string[] }
  | { type: "call"; reason: string };
