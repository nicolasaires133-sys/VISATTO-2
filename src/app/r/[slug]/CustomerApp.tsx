"use client";
// Cardápio do cliente: abre pelo QR da mesa ou pelo link do delivery.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { readableOnDark, readable } from "@/lib/color";
import { searchMenu } from "@/lib/search";
import Stamps from "./Stamps";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { lerInterface, vistaDe, type Vista } from "@/lib/interfaces";
import { api } from "@/lib/client";
import Icon from "@/components/Icon";
import { basePrice, hasRequired, picksKey, priceWith, promoActive, type Picks } from "@/lib/options";
import { couponDiscount, type Coupon } from "@/lib/coupons";
import { openState, readHours } from "@/lib/hours";
import { addressProblem, deliveryQuote, EMPTY_ADDRESS, formatAddress, readAddress, zoneKey, type Address } from "@/lib/delivery";
import { brl, PAYMENT_LABEL, type CartLine, type Category, type PublicItem as MenuItem, type PublicRestaurant } from "@/lib/format";
import { CAT_ICON, Chip3D, CloseButton, useMenuTheme, leavingPage, mini, Pill, useBigText, save, Sheet, Stepper, store, TagPill, Thumb } from "./parts";
import type { IconName } from "@/components/Icon";
import type { ChatEntry } from "./Waiter";
import { allergenLabel, categoryKind, daypartAt, hourIn, suggest, tr, type Kind, type Lang } from "@/lib/sell";
import { makeT, type T } from "./i18n";

import { MontarSheet, Ouvir, WifiSheet } from "./Extras";
import { CartaoReserva, ReservarSheet, useReserva } from "./Reservar";
import { nomesDosDias } from "@/lib/dias";
import { nomeMeio, podeMeio, precoMeio } from "@/lib/meio";
import { JuntosSheet, Montando, useMontar } from "./Juntos";
import type { NaMesa } from "@/lib/juntar";
import { SUPERFICIES } from "@/lib/superficie";
import Totem from "./Totem";
import ConvidarSheet from "./Convidar";
import { FilaAviso } from "./fila/Fila";
const DishViewer = dynamic(() => import("@/components/DishViewer"), { ssr: false });
const Waiter = dynamic(() => import("./Waiter"), { ssr: false });

export type MenuData = { restaurant: PublicRestaurant; categories: Category[]; items: MenuItem[]; waiter?: boolean };
/** andamento do pedido em aberto, mostrado no próprio cardápio */
type AoVivo = { status: string; ready: number | null; kind: "mesa" | "delivery" | "retirada" };
type LastOrder = { id: string; number: number; at: number; channel?: "mesa" | "delivery"; itemIds?: string[] };
const LANGS: { id: Lang; label: string }[] = [
  { id: "pt", label: "PT" },
  { id: "en", label: "EN" },
  { id: "es", label: "ES" },
];

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
// etiquetas de dieta que viram filtro (sem acento, minúsculas)
const DIETS = ["vegetariano", "vegano", "sem gluten", "sem lactose", "zero acucar", "fit"];
// topo da barra de categorias, para o filtro levar a pessoa até a lista
const tabsTop = () => {
  const nav = document.querySelector<HTMLElement>("nav[aria-label='Categorias']");
  return nav?.parentElement ? nav.parentElement.getBoundingClientRect().top + window.scrollY : 0;
};

/** Bolinha que voa do botão "+" até a barra do pedido (e um toque leve no celular). */
function flyToBag(from: Element | null, color: string) {
  try { navigator.vibrate?.(12); } catch {}
  if (!from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const a = from.getBoundingClientRect();
  const bag = Array.from(document.querySelectorAll("[data-bag]")).map((x) => x.getBoundingClientRect()).find((x) => x.width > 0);
  const tx = bag ? bag.left + 34 : window.innerWidth - 60, ty = bag ? bag.top + bag.height / 2 : window.innerHeight - 44;
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
  const dot = document.createElement("div");
  dot.setAttribute("aria-hidden", "true");
  Object.assign(dot.style, { position: "fixed", left: `${x0 - 9}px`, top: `${y0 - 9}px`, width: "18px", height: "18px", borderRadius: "999px", background: color, zIndex: "60", pointerEvents: "none", boxShadow: "0 4px 12px rgba(0,0,0,.25)" });
  document.body.appendChild(dot);
  const dx = tx - x0, dy = ty - y0, lift = Math.min(-60, dy * 0.2 - 80);
  const anim = dot.animate(
    [
      { transform: "translate(0,0) scale(1)" },
      { transform: `translate(${dx * 0.45}px, ${lift}px) scale(1.15)`, offset: 0.4 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.5)`, opacity: 0.6 },
    ],
    { duration: 620, easing: "cubic-bezier(.45,.05,.4,1)" }
  );
  anim.onfinish = () => dot.remove();
  setTimeout(() => dot.remove(), 900);
}

export default function CustomerApp({ slug, mesa, modo, prato = "", equipe = false, totem = false, previa = null, wifi = null, olhar = false, initial }: { slug: string; mesa: string; modo: string; prato?: string; equipe?: boolean; totem?: boolean; previa?: import("@/lib/previa").Previa | null; wifi?: { name: string; pass: string } | null; /** tela de Aparência do painel: mostra o que ainda não foi salvo e não conta visita */ olhar?: boolean; initial: MenuData }) {
  // pedido lançado pela equipe: sacola e histórico separados por mesa, sem misturar com outro cliente
  const K = equipe ? `${slug}:equipe:${mesa}` : totem ? `${slug}:totem` : slug;
  const [big, setBig] = useBigText();
  const router = useRouter();
  const [data, setData] = useState<MenuData>(initial);
  const [cart, setCart] = useState<CartLine[]>([]);
  // item do carrinho sendo editado (troca de opções, quantidade ou observação sem apagar e começar de novo)
  const [editLine, setEditLine] = useState<{ idx: number; line: CartLine } | null>(null);
  const [channel, setChannel] = useState<"mesa" | "delivery">(() => {
    const r = initial.restaurant;
    const remote = r.delivery_enabled || r.pickup_enabled; // entrega e/ou retirada no balcão
    if (modo === "delivery" && remote) return "delivery";
    if (mesa && r.dine_in_enabled) return "mesa";
    return remote && !mesa ? "delivery" : r.dine_in_enabled ? "mesa" : "delivery";
  });
  const [table, setTable] = useState(mesa);
  // abriu pelo QR da mesa: o cardápio já fica na mesa certa (sem entrega no meio do caminho)
  const fromQr = Boolean(mesa) && Boolean(initial.restaurant.dine_in_enabled);
  const [look, setLook] = useState<Partial<MenuData["restaurant"]>>({});
  const [allCats, setAllCats] = useState(false);
  const [who, setWho] = useState("");
  const [activeCat, setActiveCat] = useState("");
  const [detail, setDetail] = useState<MenuItem | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [buildOpen, setBuildOpen] = useState(false);
  const [wifiOpen, setWifiOpen] = useState(false);
  const [together, setTogether] = useState<{ title: string; sub: string; list: NaMesa[] } | null>(null);
  const [offline, setOffline] = useState(false);
  const [invite, setInvite] = useState<{ item: MenuItem; dia?: string; hora?: string } | null>(null);
  const [bookOpen, setBookOpen] = useState(false);
  const booking = useReserva(slug);
  const [totemOrder, setTotemOrder] = useState<number | null>(null);
  const [chat, setChat] = useState<ChatEntry[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [toast, setToast] = useState("");
  const [undo, setUndo] = useState<(() => void) | null>(null);
  const [live, setLive] = useState<AoVivo | null>(null);
  const [topGone, setTopGone] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [side, setSide] = useState<"" | "next" | "prev">("");
  const headerRef = useRef<HTMLElement>(null);
  const before = useRef(0);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [lastOrder, setLastOrder] = useState<LastOrder | null>(null);
  const [lang, setLangState] = useState<Lang>("pt");
  const [roundOff, setRoundOff] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [diet, setDiet] = useState("");
  const [favs, setFavs] = useState<string[]>([]);
  const [hist, setHist] = useState<Record<string, number>>({});
  const [card, setCard] = useState<{ stamps: number; goal: number; ready: boolean } | null>(null);
  const loyalty = data.restaurant.loyalty?.on ? data.restaurant.loyalty : null;
  const loaded = useRef(false);
  const tabsRef = useRef<HTMLDivElement>(null);
  const clickedTab = useRef(0);

  // sem internet (sinal ruim no salão): o cardápio já visto continua abrindo
  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
    const f = () => setOffline(!navigator.onLine);
    f();
    window.addEventListener("online", f);
    window.addEventListener("offline", f);
    return () => { window.removeEventListener("online", f); window.removeEventListener("offline", f); };
  }, []);

  // estado salvo no aparelho + cardápio atualizado (preço e disponibilidade mudam durante o serviço)
  useEffect(() => {
    const savedCart = store<CartLine[]>(`gia:${K}:cart`, []).filter((l) => initial.items.some((i) => i.id === l.itemId));
    setCart(savedCart);
    // veio do "Pedir de novo": abre a sacola já com os pratos
    if (savedCart.length && new URLSearchParams(window.location.search).get("sacola") === "1") setTimeout(() => setCartOpen(true), 300);
    setChat(store<ChatEntry[]>(`gia:${K}:chat`, []));
    const lo = store<LastOrder | null>(`gia:${K}:last`, null);
    if (lo && Date.now() - lo.at < 3 * 3600_000) setLastOrder(lo);
    let sid = store<string>("gia:sid", "");
    if (!sid) {
      sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
      save("gia:sid", sid);
    }
    setSessionId(sid);
    // idioma: o que o cliente escolheu antes, senão o do celular (se o restaurante traduziu o cardápio)
    const langs = initial.restaurant.languages ?? [];
    const saved = store<string>("gia:lang", "");
    const device = (navigator.language || "pt").slice(0, 2);
    const pick = [saved, device].find((l) => l === "pt" || ((l === "en" || l === "es") && langs.includes(l)));
    if (pick) setLangState(pick as Lang);
    save("gia:lang-em-uso", pick ?? "pt");
    setRecent(store<string[]>(`gia:${K}:buscas`, []));
    setRoundOff(store<string>(`gia:${K}:round`, "") === lo?.id);
    setFavs(store<string[]>(`gia:${K}:fav`, []));
    setHist(store<Record<string, number>>(`gia:${K}:hist`, {}));
    const tel = store<{ phone?: string }>("gia:customer", {}).phone ?? "";
    if (r.loyalty?.on && tel.replace(/\D/g, "").length >= 10)
      api<{ stamps: number; goal: number; ready: boolean }>(`/api/r/${slug}/fidelidade?tel=${encodeURIComponent(tel)}`).then(setCard).catch(() => {});
    loaded.current = true;
    const tick = setInterval(() => setNow(Date.now()), 60_000);
    setWho(equipe || totem || olhar ? "" : (store<{ name?: string }>("gia:customer", {}).name ?? "").trim().split(/\s+/)[0].slice(0, 20));
    if (!olhar) fetch(`/api/r/${slug}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "visit", sessionId: sid }),
    }).catch(() => {});
    const refresh = () => api<MenuData>(`/api/r/${slug}`).then(setData).catch(() => {});
    const t = setInterval(() => !document.hidden && refresh(), 90_000);
    const onVisible = () => !document.hidden && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t);
      clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!prato) return;
    const it = initial.items.find((i) => i.id === prato);
    if (it) setDetail(it);
  }, [prato, initial]);

  useEffect(() => {
    if (loaded.current) save(`gia:${K}:cart`, cart);
  }, [cart, slug]);
  useEffect(() => {
    if (loaded.current) save(`gia:${K}:chat`, chat.slice(-30));
  }, [chat, slug]);

  // o painel manda as escolhas de aparência antes de salvar (só da mesma origem, só estes campos)
  useEffect(() => {
    if (!olhar) return;
    const f = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || !e.data?.aparencia) return;
      const a = e.data.aparencia, o: Record<string, string> = {};
      for (const k of ["menu_ui", "menu_theme", "menu_style", "primary_color", "brand2", "logo_url", "cover_url", "surface"]) if (typeof a[k] === "string") o[k] = a[k];
      // sem animação de troca aqui: dentro de um quadro, trocas seguidas derrubam a aba no Chrome
      setLook(o);
    };
    window.addEventListener("message", f);
    window.parent.postMessage({ cardapioPronto: true }, window.location.origin);
    return () => window.removeEventListener("message", f);
  }, [olhar]);
  const { categories, items } = data;
  const r = useMemo(() => ({ ...data.restaurant, ...look }), [data.restaurant, look]);
  useMenuTheme(r.menu_theme);
  const ui = lerInterface(r.menu_ui), vista = vistaDe(ui);
  const topo = ui === "marca" || ui === "revista" ? "centro" : ui === "vitrine" ? "foto" : "cartao";
  const t = useMemo(() => makeT(lang), [lang]);
  // leitor de tela fala no idioma escolhido
  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : lang === "es" ? "es" : "pt-BR";
    if (loaded.current) save("gia:lang-em-uso", lang); // o acompanhamento e a conta seguem no mesmo idioma
  }, [lang]);
  const langs = r.languages ?? [];
  const setLang = (l: Lang) => {
    setLangState(l);
    save("gia:lang", l);
  };
  const color = readable(r.primary_color);
  // horário de funcionamento (recalcula a cada minuto junto com "now")
  const hoursNow = useMemo(() => openState(readHours(r.hours), new Date(now)), [r.hours, now]);
  const closed = !hoursNow.open;
  const paused = r.accepting_orders === false || closed;
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const catName = useMemo(() => new Map(categories.map((c) => [c.id, tr(c, lang).name])), [categories, lang]);
  // símbolo de cada categoria (bebidas, combos, pizzas...) para as abas, os títulos e os pratos sem foto
  const catIcon = useMemo(() => new Map(categories.map((c) => [c.id, c.icon || "prato"])), [categories]);
  const kinds = useMemo(() => new Map(categories.map((c) => [c.id, categoryKind(c.name)])), [categories]);
  const kindOf = (catId: string | null): Kind => kinds.get(catId ?? "") ?? "principal";
  const daypart = useMemo(() => daypartAt(hourIn()), [now]); // eslint-disable-line react-hooks/exhaustive-deps
  const name = (i: MenuItem) => tr(i, lang).name;
  const lines = cart.filter((l) => byId.get(l.itemId)?.available && (!l.half || byId.get(l.half)?.available));
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + unitOf(byId.get(l.itemId)!, l.opts, byId.get(l.half ?? "")) * l.qty, 0);
  const qtyOf = (id: string) => lines.reduce((s, l) => s + (l.itemId === id ? l.qty : 0), 0);

  // filtros de dieta: só aparecem os que existem nas etiquetas do cardápio
  const dietOpts = useMemo(() => {
    const seen = new Map<string, string>();
    for (const i of items) for (const tag of i.tags) { const k = norm(tag); if (DIETS.includes(k) && !seen.has(k)) seen.set(k, tag); }
    // "Em 3D" só ajuda quando uma parte do cardápio tem 3D
    const n3d = items.filter((i) => i.model).length;
    return [...(n3d >= 2 && n3d < items.length ? [{ id: "3d", label: t("only3d") }] : []), ...DIETS.filter((d) => seen.has(d)).map((d) => ({ id: d, label: seen.get(d)! }))];
  }, [items, t]);
  const dietLabel = dietOpts.find((d) => d.id === diet)?.label ?? "";
  const fits = useCallback(
    (i: MenuItem) => !diet || (diet === "3d" ? Boolean(i.model) : i.tags.some((tag) => norm(tag) === diet || (diet === "vegetariano" && norm(tag) === "vegano"))),
    [diet]
  );
  const groups = useMemo(
    () =>
      [
        ...categories.map((c) => ({ id: c.id, name: catName.get(c.id) ?? c.name, icon: c.icon || "prato", items: items.filter((i) => i.category_id === c.id && fits(i)) })),
        { id: "outros", name: t("others"), icon: "prato", items: items.filter((i) => (!i.category_id || !catName.has(i.category_id)) && fits(i)) },
      ].filter((g) => g.items.length),
    [categories, items, catName, t, fits]
  );
  const featured = useMemo(() => items.filter((i) => (i.featured || i.popular) && i.available && fits(i)).sort((a, b) => Number(!!b.popular) - Number(!!a.popular)).slice(0, 10), [items, fits]);
  // capa sem foto: os pratos mais bonitos da casa (com foto ou 3D primeiro)
  const heroItems = useMemo(() => {
    const pool = items.filter((i) => i.available && i.photo_mode !== "none");
    const score = (i: MenuItem) => (i.image ? 4 : 0) + (i.featured ? 2 : 0) + (i.model ? 1 : 0);
    return [...pool].sort((a, b) => score(b) - score(a)).slice(0, 3);
  }, [items]);
  // ofertas valendo agora (preço promocional no dia e horário certos) ficam numa vitrine no topo
  const offers = useMemo(() => items.filter((i) => i.available && promoActive(i.promo ?? null, i.price_cents) && fits(i)).slice(0, 10), [items, fits, now]); // eslint-disable-line react-hooks/exhaustive-deps
  // favoritos e o que a pessoa já pediu neste restaurante (fica guardado só no celular dela)
  const usuals = useMemo(() => {
    const score = (id: string) => (favs.includes(id) ? 1000 : 0) + (hist[id] ?? 0);
    return items.filter((i) => i.available && score(i.id) > 0 && fits(i)).sort((a, b) => score(b.id) - score(a.id)).slice(0, 8);
  }, [items, favs, hist, fits]);
  function toggleFav(id: string) {
    setFavs((f) => {
      const next = f.includes(id) ? f.filter((x) => x !== id) : [id, ...f].slice(0, 40);
      save(`gia:${K}:fav`, next);
      if (!f.includes(id)) flash(t("favSaved"));
      return next;
    });
  }
  // andamento do pedido em aberto: a pessoa continua vendo o cardápio sem perder o pedido de vista
  useEffect(() => {
    if (!lastOrder || equipe || totem || olhar) return;
    let on = true, was = "";
    let timer: ReturnType<typeof setInterval>;
    const load = () => api<any>(`/api/r/${slug}/orders/${lastOrder.id}`).then((d) => {
      if (!on) return;
      const st = d.order.status as string;
      setLive({ status: st, ready: d.eta ? new Date(d.order.created_at).getTime() + d.eta.minutes * 60_000 : null, kind: d.order.channel === "delivery" ? (d.order.pickup ? "retirada" : "delivery") : "mesa" });
      if (was && was !== st && (st === "pronto" || st === "saiu")) { try { navigator.vibrate?.([180, 100, 180]); } catch {} flash(liveTitle(st, d.order.channel === "mesa" ? "mesa" : d.order.pickup ? "retirada" : "delivery")); }
      was = st;
      if (st === "entregue" || st === "cancelado") clearInterval(timer);
    }).catch(() => {});
    load();
    timer = setInterval(() => !document.hidden && load(), 15_000);
    return () => { on = false; clearInterval(timer); };
  }, [lastOrder?.id, slug]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = headerRef.current;
    if (!el || !lastOrder) return;
    const io = new IntersectionObserver(([e]) => setTopGone(!e.isIntersecting), { rootMargin: "-40px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [lastOrder?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // pratos marcados para esta hora do dia (almoço, noite...)
  const forNow = useMemo(() => items.filter((i) => i.available && i.dayparts?.includes(daypart) && fits(i)).slice(0, 8), [items, daypart, fits]);
  // segunda rodada: uns 25 minutos depois do pedido na mesa, sugere sobremesa (ou bebida)
  const round = useMemo(() => {
    if (!lastOrder || lastOrder.channel !== "mesa" || roundOff || paused) return null;
    if (now - lastOrder.at < 25 * 60_000) return null;
    const ordered = lastOrder.itemIds ?? [];
    const hadDessert = ordered.some((id) => kindOf(byId.get(id)?.category_id ?? null) === "sobremesa");
    const want: Kind = hadDessert ? "bebida" : "sobremesa";
    const list = items.filter((i) => i.available && kindOf(i.category_id) === want).sort((a, b) => Number(!!b.promote) - Number(!!a.promote) || Number(!!b.model) - Number(!!a.model)).slice(0, 3);
    return list.length ? { kind: want, list } : null;
  }, [lastOrder, roundOff, paused, now, items, byId]); // eslint-disable-line react-hooks/exhaustive-deps
  const results = useMemo(() => {
    if (norm(query.trim()).length < 2) return null;
    return searchMenu(items, query, (i) => ({
      name: `${i.name} ${tr(i, lang).name}`,
      rest: `${i.description} ${tr(i, lang).description} ${i.tags.join(" ")} ${catName.get(i.category_id ?? "") ?? ""}`,
    }));
  }, [query, items, catName, lang]);

  // a aba ativa acompanha a rolagem
  useEffect(() => {
    if (results) return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-cat]"));
    if (!sections.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (Date.now() - clickedTab.current < 900) return;
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setActiveCat((vis.target as HTMLElement).dataset.cat || "");
      },
      { rootMargin: "-120px 0px -65% 0px" }
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [groups, featured.length, forNow.length, usuals.length, offers.length, results]);
  useEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${activeCat}"]`);
    el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [activeCat]);

  function track(type: "view3d" | "ar", itemId: string) {
    if (olhar) return;
    fetch(`/api/r/${slug}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, itemId, sessionId }),
      keepalive: true,
    }).catch(() => {});
  }

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function flash(msg: string, desfazer?: () => void) {
    setToast(msg);
    setUndo(() => desfazer ?? null);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), desfazer ? 6000 : 2000);
  }

  function addToCart(itemId: string, qty = 1, notes = "", viaAi = false, viaSuggest = false, from?: Element | null, opts?: Picks, half?: string) {
    const item = byId.get(itemId);
    if (!item || !item.available) return;
    // prato com escolha obrigatória (tamanho, ponto...): abre a folha do prato para a pessoa escolher
    if (!opts && hasRequired(item.options)) {
      setChatOpen(false);
      setCartOpen(false);
      setDetail(item);
      flash(t("chooseOptions", { name: name(item) }));
      return;
    }
    flyToBag(from ?? null, color);
    const key = picksKey(opts);
    setCart((c) => {
      const i = c.findIndex((l) => l.itemId === itemId && l.notes === notes && picksKey(l.opts) === key && (l.half ?? "") === (half ?? ""));
      if (i >= 0) {
        const copy = [...c];
        copy[i] = { ...copy[i], qty: Math.min(50, copy[i].qty + qty), viaAi: copy[i].viaAi || viaAi, viaSuggest: copy[i].viaSuggest || viaSuggest };
        return copy;
      }
      return [...c, { itemId, qty, notes, viaAi, viaSuggest, ...(opts && Object.keys(opts).length ? { opts } : {}), ...(half ? { half } : {}) }];
    });
    flash(t("added", { name: `${qty > 1 ? `${qty}x ` : ""}${lineName(item, byId.get(half ?? ""), lang)}` }));
  }
  /** pratos em 3D da mesma parte do cardápio, para trocar sem sair da câmera (o atual vem primeiro) */
  const arList = (cur: MenuItem) =>
    cur.model
      ? [cur, ...items.filter((i) => i.model && i.id !== cur.id && i.available && i.category_id === cur.category_id), ...items.filter((i) => i.model && i.available && i.popular && i.category_id !== cur.category_id && i.id !== cur.id)]
          .slice(0, 9)
          .map((i) => ({ id: i.id, name: name(i), price_cents: basePrice(i), glb: i.model!.glb, image: mini(i.image), canAdd: !paused && i.available && !hasRequired(i.options) }))
      : undefined;
  const suggestFor = (ids: string[], limit = 3, exclude: string[] = []) =>
    suggest(ids, items, kindOf, { daypart, limit, exclude }).map((id) => byId.get(id)!).filter(Boolean);

  function goTo(id: string) {
    clickedTab.current = Date.now();
    setActiveCat(id);
    document.getElementById(id === "destaques" || id === "agora" || id === "sempre" || id === "ofertas" ? id : `cat-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const tabs: { id: string; name: string; icon: string }[] = [
    ...(offers.length ? [{ id: "ofertas", name: t("offersTab"), icon: "tag" }] : []),
    ...(usuals.length ? [{ id: "sempre", name: t("againTab"), icon: "heart" }] : []),
    ...(forNow.length ? [{ id: "agora", name: t("nowTab"), icon: "clock" }] : []),
    ...(featured.length ? [{ id: "destaques", name: t("featuredTab"), icon: "star" }] : []),
    ...groups.map((g) => ({ id: g.id, name: g.name, icon: CAT_ICON[g.icon] ?? "bowl" })),
  ];
  const liveTitle = (st: string, kind: AoVivo["kind"]) => t(st === "preparo" ? "lvCook" : st === "pronto" ? (kind === "retirada" ? "lvPick" : "lvReady") : st === "saiu" ? "lvOut" : st === "entregue" ? "lvDone" : st === "cancelado" ? "lvNo" : "lvSent");
  const liveSub = live?.ready ? t(live.kind === "delivery" ? "lvArrive" : "lvAt", { h: new Date(live.ready).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) }) : t("trackOrder");
  const liveOn = Boolean(lastOrder && live && !["entregue", "cancelado"].includes(live.status));

  function openSearch() {
    before.current = window.scrollY;
    setSearching(true);
  }
  function closeSearch(back = true) {
    setSearching(false);
    setQuery("");
    if (back) requestAnimationFrame(() => window.scrollTo({ top: before.current }));
  }
  // a busca começa sempre no alto da lista, onde quer que a pessoa estivesse
  useEffect(() => {
    if (searching && window.innerWidth < 1024) window.scrollTo({ top: tabsTop() });
    else if (searching && window.scrollY > tabsTop()) window.scrollTo({ top: tabsTop() });
  }, [searching, query]);
  function remember() {
    const q = query.trim();
    if (q.length < 3 || !results?.length || totem) return;
    setRecent((l) => { const n = [q, ...l.filter((x) => norm(x) !== norm(q))].slice(0, 5); save(`gia:${K}:buscas`, n); return n; });
  }
  /** pratos vizinhos, na ordem em que aparecem na tela */
  const around = (cur: MenuItem) => {
    const list = (results && results.some((i) => i.id === cur.id) ? results : groups.find((g) => g.items.some((i) => i.id === cur.id))?.items ?? []).filter((i) => i.available || i.id === cur.id);
    const k = list.findIndex((i) => i.id === cur.id);
    return { prev: list[k - 1], next: k < 0 ? undefined : list[k + 1] };
  };
  const removeLine = (idx: number) => {
    const line = cart[idx], it = line && byId.get(line.itemId);
    if (!it) return;
    setCart((c) => c.filter((_, n) => n !== idx));
    flash(t("removed", { name: lineName(it, byId.get(line.half ?? ""), lang) }), () => setCart((c) => [...c.slice(0, idx), line, ...c.slice(idx)]));
  };

  const canCall = r.dine_in_enabled && channel === "mesa" && !totem;

  const controles = <>
          <button type="button" aria-pressed={big} onClick={() => setBig(!big)} className={`absolute left-4 top-4 z-[2] inline-flex h-9 items-center gap-1.5 rounded-full px-3 fs-13 font-bold ring-1 ring-white/20 backdrop-blur transition-colors ${big ? "bg-[#ffffff] text-[#172033]" : "bg-black/60 text-white"}`}>
            <span aria-hidden className="fs-16 leading-none">A+</span> <span className="sr-only sm:not-sr-only">{t("bigText")}</span>
          </button>
          {langs.length > 0 && (
            <div className="absolute right-4 top-4 z-[2] flex rounded-full bg-black/45 p-0.5 fs-12 font-bold text-white ring-1 ring-white/20 backdrop-blur" role="group" aria-label={t("language")}>
              {LANGS.filter((l) => l.id === "pt" || langs.includes(l.id)).map((l) => (
                <button key={l.id} aria-pressed={lang === l.id} onClick={() => setLang(l.id)} className={`rounded-full px-2.5 py-1 transition-colors ${lang === l.id ? "bg-white text-ink" : "text-white"}`}>{l.label}</button>
              ))}
            </div>
          )}
    </>;
  const logo = (cls: string, extra = "") => r.logo_url
    ? <img src={r.logo_url} alt={`Logo ${r.name}`} className={`bg-[#ffffff] object-cover shadow-md ${extra} ${cls}`} />
    : <span className={`logo-letra grid place-items-center font-display font-extrabold text-white shadow-md ${extra} ${cls}`} style={{ background: color }} aria-hidden>{r.name.trim().charAt(0).toUpperCase()}</span>;
  const endereco = (cls: string) => r.address ? (
    <p className={`endereco mt-1 flex items-start gap-1 fs-13.5 ${cls}`}><Icon name="pin" size={15} className="mt-0.5 shrink-0" /><span className="line-clamp-1 md:line-clamp-2">{r.address}</span></p>
  ) : null;
  // quem já pediu aqui é recebido pelo nome (guardado só no aparelho da pessoa)
  const saudacao = who ? <p className="mt-1 fs-14.5 font-semibold">{t("welcomeBack", { n: who })}</p> : null;
  const chips = <div className="chips flex flex-wrap items-center gap-2">
            {fromQr && <span className="na-mesa inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 fs-13.5 font-bold text-white" style={{ background: "#172033" }}><Icon name="table" size={15} /> {t("youAtTable", { n: table })}</span>}
            {hoursNow.label && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-2.5 py-1 fs-12.5 font-semibold text-black/75">
                <span className={`h-2 w-2 rounded-full ${hoursNow.open ? "bg-emerald-500" : "bg-red-500"}`} aria-hidden />
                {hoursNow.label}
              </span>
            )}
            {items.some((i) => i.model) && (
              <span className="hidden items-center gap-1.5 rounded-full bg-black/[0.05] px-2.5 py-1 fs-12.5 font-semibold text-black/75 md:inline-flex">
                <Icon name="cube" size={13} stroke={2} /> {t("has3d")}
              </span>
            )}
            {wifi && (
              <button type="button" onClick={() => setWifiOpen(true)} className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-black/[0.05] px-3 py-1 fs-12.5 font-semibold text-black/75 underline-offset-2 hover:underline">
                <Icon name="wifi" size={14} stroke={2} /> Wi-Fi
              </button>
            )}
          </div>;
  const modoPedido = fromQr ? null : (r.dine_in_enabled || r.delivery_enabled || r.pickup_enabled) && (
            <div className="modos flex rounded-2xl bg-black/[0.05] p-1 fs-13.5 font-semibold" role="tablist" aria-label={t("howOrder")}>
              {r.dine_in_enabled && (
                <button role="tab" aria-selected={channel === "mesa"} onClick={() => setChannel("mesa")} className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 transition-colors duration-200 ${channel === "mesa" ? "bg-white text-ink shadow-sm" : "text-black/60"}`}>
                  <Icon name="table" size={16} />
                  {table ? `${t("table")} ${table}` : t("atTable")}
                </button>
              )}
              {(r.delivery_enabled || r.pickup_enabled) && (
                <button role="tab" aria-selected={channel === "delivery"} onClick={() => setChannel("delivery")} className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 transition-colors duration-200 ${channel === "delivery" ? "bg-white text-ink shadow-sm" : "text-black/60"}`}>
                  <Icon name={r.delivery_enabled ? "bike" : "bag"} size={16} />
                  {r.delivery_enabled ? t("delivery") : t("pickupShort")}
                </button>
              )}
            </div>
          );

  return (
    <main data-estilo={r.menu_style || "moderno"} data-ui={ui} className="mx-auto min-h-dvh max-w-2xl bg-white pb-40 sm:my-0 md:max-w-none" style={{ ["--color-brand" as any]: color, ["--accent-light" as any]: color, ["--accent-dark" as any]: readableOnDark(color), ["--cor2" as any]: r.brand2 || `color-mix(in srgb, ${color} 55%, white)` }}>
      {ui === "vidro" && <div aria-hidden className="vidro-fundo"><i style={{ backgroundImage: r.cover_url ? `url("${mini(r.cover_url).replace(/["\\]/g, "")}")` : undefined }} /></div>}
      {previa && (
        <div className="flex items-center gap-3 px-4 py-2.5" style={{ background: "#141b2d", color: "#fff" }}>
          <p className="min-w-0 flex-1 fs-13.5 leading-snug"><b>Prévia: {previa.casa}.</b> Os pratos são de exemplo.</p>
          <a target="_top" href={`/cadastro?casa=${encodeURIComponent(previa.casa)}${previa.cor ? `&cor=${previa.cor.slice(1)}` : ""}&exemplo=${slug}&ui=${ui}`} className="inline-flex min-h-10 shrink-0 items-center rounded-full px-3.5 fs-13.5 font-bold" style={{ background: "#fff", color: "#141b2d" }}>Quero este</a>
        </div>
      )}
      {offline && <p role="status" className="sticky top-0 z-30 bg-amber-100 px-4 py-2.5 text-center fs-14 font-semibold text-amber-950">{t("offline")}</p>}
      {equipe && (
        <p className="flex items-center justify-between gap-3 bg-[#172033] px-4 py-2.5 fs-14 font-semibold text-white">
          <span>Pedido lançado pela equipe · Mesa {mesa}</span>
          <a href="/painel" className="shrink-0 underline underline-offset-2">Voltar ao painel</a>
        </p>
      )}
      <header ref={headerRef} className="relative">
        {topo === "centro" ? (
          /* Da marca: um campo inteiro na cor da casa. Revista: a mesma ordem, em papel claro. */
          <div className={`topo-centro relative overflow-hidden px-5 pb-5 pt-5 text-center md:pb-7 md:pt-12 ${ui === "marca" ? "na-cor" : ""}`}>
            {ui === "marca" && r.cover_url && <img src={mini(r.cover_url)} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity" />}
            {controles}
            <div className="relative mx-auto max-w-xl">
              {logo("mx-auto h-[76px] w-[76px] rounded-[23px] fs-34 md:h-[104px] md:w-[104px] md:rounded-[30px] md:text-[44px]", "logo-centro")}
              <h1 className="mt-3 text-balance font-display fs-30 font-extrabold leading-[1.02] md:mt-4 md:text-[40px]">{r.name}</h1>
              {endereco("justify-center")}
              {saudacao}
              <div className="mt-3 [&>.chips]:justify-center">{chips}</div>
              {modoPedido && <div className="mx-auto mt-3 max-w-md">{modoPedido}</div>}
            </div>
          </div>
        ) : topo === "foto" ? (
          /* Vitrine: a foto da casa toma o topo e o nome vai por cima dela */
          <>
            <div className="relative h-[228px] overflow-hidden bg-ink md:h-[420px]">
              {r.cover_url ? (
              <img src={mini(r.cover_url)} alt="" fetchPriority="high" decoding="async" className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full grid-cols-3" aria-hidden>
                {heroItems.map((i) => (
                  <Thumb key={i.id} item={i} icon={catIcon.get(i.category_id ?? "")} art={0.82} className="h-full w-full" />
                ))}
              </div>
            )}
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-black/10 to-black/85" />
              {controles}
              <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[1400px] items-end gap-4 p-5 text-white lg:px-8 lg:pb-8">
                {logo("h-[76px] w-[76px] shrink-0 rounded-[22px] fs-30", "ring-2 ring-white/85")}
                <div className="min-w-0 flex-1 pb-0.5">
                  <h1 className="text-balance font-display fs-32 font-extrabold leading-[1.02] md:text-[52px]">{r.name}</h1>
                  {endereco("text-white/85")}
                  {saudacao}
                </div>
              </div>
            </div>
            <div className="mx-auto max-w-[1400px] space-y-3 px-5 pt-4 md:flex md:items-center md:justify-between md:gap-6 md:space-y-0 lg:px-8">{chips}{modoPedido && <div className="md:min-w-[320px]">{modoPedido}</div>}</div>
          </>
        ) : (
          <>
            {/* capa: a foto da loja; sem foto, um mosaico com os pratos da casa */}
            <div className="relative h-[136px] overflow-hidden bg-ink md:h-[280px]">
              {r.cover_url ? (
              <img src={mini(r.cover_url)} alt="" fetchPriority="high" decoding="async" className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full grid-cols-3" aria-hidden>
                {heroItems.map((i) => (
                  <Thumb key={i.id} item={i} icon={catIcon.get(i.category_id ?? "")} art={0.82} className="h-full w-full" />
                ))}
              </div>
            )}
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-black/5 to-black/45" />
              {controles}
            </div>
            {/* cartão da loja, por cima da capa */}
            <div className="painel-vidro relative z-[1] mx-4 -mt-12 rounded-[26px] bg-white p-4 shadow-[0_18px_40px_-24px_rgba(23,32,51,0.45)] ring-1 ring-black/[0.06] md:mx-auto md:max-w-[760px] md:p-6">
              <div className="flex items-start gap-3.5">
                {logo("-mt-10 h-[72px] w-[72px] shrink-0 rounded-[20px] fs-30", "ring-4 ring-white")}
                <div className="min-w-0 flex-1">
                  <h1 className="font-display fs-26 font-extrabold leading-[1.05]">{r.name}</h1>
                  {endereco("text-black/60")}
                  {saudacao}
                </div>
              </div>
              <div className="mt-3 space-y-3">{chips}{modoPedido}</div>
            </div>
          </>
        )}

        <div className="avisos space-y-3 px-4 pt-3 empty:hidden md:mx-auto md:max-w-[1400px] md:px-5 lg:px-8 lg:pt-5">
          {paused && (
            <p className="flex gap-2 rounded-2xl bg-amber-50 p-3.5 fs-14 text-amber-950 ring-1 ring-amber-200/60">
              <Icon name="pause" size={18} className="mt-0.5" />
              {closed ? t("closedNow", { when: hoursNow.label.replace(/^Fechado agora · /, "") }) : t("paused")}
            </p>
          )}

          {lastOrder && (
            <a href={`/r/${slug}/pedido/${lastOrder.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-black/[0.08] transition-colors hover:bg-black/[0.02]">
              <span className="grid h-10 w-10 place-items-center rounded-full text-white" style={{ background: color }}><Icon name="receipt" size={20} /></span>
              <span className="flex-1 fs-14.5">
                <b className="block">{live ? `#${lastOrder.number} · ${liveTitle(live.status, live.kind)}` : t("orderSent", { n: lastOrder.number })}</b>
                <span className="text-black/60">{liveOn ? liveSub : t("trackOrder")}</span>
                {liveOn && <Andamento status={live!.status} color={color} />}
              </span>
              <Icon name="right" size={18} className="text-black/40" />
            </a>
          )}
        </div>
        <div className="atalhos no-scrollbar flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1 pt-3 empty:hidden md:mx-auto md:grid md:max-w-[1400px] md:auto-rows-fr md:grid-cols-[repeat(auto-fit,minmax(300px,1fr))] md:gap-3 md:px-5 lg:px-8">

          {loyalty && (
            <div className="order-last rounded-2xl p-3.5 ring-1 ring-black/[0.06]" style={{ background: `color-mix(in srgb, ${color} 8%, var(--surface, white))` }}>
              <p className="flex items-center gap-2 fs-14.5 font-bold"><span style={{ color: "var(--accent-ink)" }}><Icon name="gift" size={18} /></span> {card?.ready ? t("loyaltyReady") : t("loyaltyTitle")}</p>
              <p className="mt-0.5 fs-13.5 text-black/65">
                {card?.ready
                  ? t("loyaltyReadySub", { r: loyalty.reward })
                  : card
                    ? t("loyaltyProgress", { n: card.stamps, g: card.goal, r: loyalty.reward })
                    : t("loyaltyHow", { g: loyalty.goal, r: loyalty.reward })}
              </p>
              {card && <div className="[&_span]:h-6 [&_span]:w-6 [&>div]:mt-2"><Stamps n={card.stamps} goal={card.goal} color={color} /></div>}
            </div>
          )}

          {booking.mine && !equipe && !totem && (
            <CartaoReserva onInvite={() => { const it = items.find((i) => i.available && i.model && (i.featured || i.popular)) ?? items.find((i) => i.available && i.model) ?? items[0]; if (it) setInvite({ item: it, dia: booking.mine!.day, hora: booking.mine!.hour }); }} mine={booking.mine} lang={lang} t={t} onHide={() => booking.set(null)} onCancel={() => api(`/api/r/${slug}/reservas`, { body: { cancelar: booking.mine!.id } }).then(() => booking.set({ ...booking.mine!, status: "cancelada" })).catch((e) => flash(e.message))} />
          )}
          {r.booking?.on && !fromQr && !equipe && !totem && !(booking.mine && ["pedida", "confirmada"].includes(booking.mine.status)) && (
            <button type="button" onClick={() => setBookOpen(true)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left ring-1 ring-black/[0.08] transition active:scale-[0.99] hover:bg-black/[0.02]">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/[0.05]" style={{ color: "var(--accent-ink)" }}><Icon name="clock" size={20} /></span>
              <span className="min-w-0 flex-1">
                <span className="block fs-15 font-bold">{t("bkCta")}</span>
                <span className="block fs-13.5 text-black/60">{t("bkCtaSub")}</span>
              </span>
              <Icon name="right" size={18} className="text-black/40" />
            </button>
          )}

          {!paused && !equipe && items.filter((i) => i.available).length >= 8 && (
            <button type="button" onClick={() => setBuildOpen(true)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left ring-1 ring-black/[0.08] transition active:scale-[0.99] hover:bg-black/[0.02]">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/[0.05]" style={{ color: "var(--accent-ink)" }}><Icon name="table" size={20} /></span>
              <span className="min-w-0 flex-1">
                <span className="block fs-15 font-bold">{t("buildCta")}</span>
                <span className="block fs-13.5 text-black/60">{t("buildCtaSub")}</span>
              </span>
              <Icon name="right" size={18} className="text-black/40" />
            </button>
          )}

          {data.waiter && (
            <button onClick={() => setChatOpen(true)} className="flex w-full items-center gap-3 rounded-2xl bg-ink p-4 text-left text-white transition active:scale-[0.99]">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white" style={{ background: color }}><Icon name="chat" size={22} /></span>
              <span className="flex-1">
                <span className="block font-display fs-17 font-bold">{t("askWaiter", { name: r.ai_name })}</span>
                <span className="block fs-13.5 text-white/70">{t("askWaiterSub")}</span>
              </span>
              <Icon name="right" size={18} />
            </button>
          )}
        </div>

      </header>

      {/* No celular: barra de categorias em cima. No computador: categorias à esquerda, pratos no meio e o pedido à direita. */}
      <div className={`lg:mx-auto lg:grid lg:max-w-[1400px] lg:gap-6 lg:px-8 ${paused || totem ? "lg:grid-cols-[230px_minmax(0,1fr)]" : "lg:grid-cols-[230px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)_310px]"}`}>
      <nav className="barra-cats sticky top-0 z-10 border-b border-line bg-white/95 backdrop-blur lg:top-4 lg:mt-6 lg:max-h-[calc(100dvh-2rem)] lg:self-start lg:overflow-y-auto lg:border-0 lg:bg-transparent lg:backdrop-blur-none" aria-label="Categorias">
        {searching && (
          <div className="flex items-center gap-2 px-5 py-2.5 lg:mb-2 lg:block lg:p-0 lg:text-right">
            <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-[#efefeb] px-4">
              <Icon name="search" size={18} className="text-black/60" />
              <span className="sr-only">{t("search")}</span>
              <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchPh")} onKeyDown={(e) => { if (e.key === "Enter") { remember(); e.currentTarget.blur(); } if (e.key === "Escape") closeSearch(); }} className="h-full min-w-0 flex-1 bg-transparent text-base outline-none" enterKeyHint="search" />
              {query && <button type="button" onClick={(e) => { setQuery(""); (e.currentTarget.parentElement?.querySelector("input") as HTMLInputElement)?.focus(); }} aria-label={t("clearSearch")} className="-mr-2.5 grid h-10 w-10 shrink-0 place-items-center rounded-full text-black/60"><Icon name="close" size={16} stroke={2.4} /></button>}
            </label>
            <button onClick={() => closeSearch()} className="min-h-11 px-1 fs-14.5 font-semibold">{t("cancel")}</button>
          </div>
        )}
          <div className={`items-center lg:flex lg:flex-col lg:items-stretch ${searching ? "hidden" : "flex"}`}>
            <button onClick={openSearch} aria-label={t("search")} className={`ml-2 h-11 w-11 shrink-0 place-items-center rounded-full ${searching ? "hidden" : "grid lg:flex"} lg:mb-2 lg:ml-0 lg:w-full lg:items-center lg:justify-start lg:gap-2.5 lg:bg-[#efefeb] lg:px-4`}>
              <Icon name="search" size={21} /><span aria-hidden className="hidden fs-14.5 font-semibold lg:inline">{t("search")}</span>
            </button>
            {groups.length > 3 && (
              <button onClick={() => setAllCats(true)} aria-label={t("allCats")} className="grid h-11 w-10 shrink-0 place-items-center rounded-full lg:hidden"><Icon name="grid" size={20} /></button>
            )}
            <div ref={tabsRef} className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto py-3 pl-2 pr-5 [mask-image:linear-gradient(90deg,transparent,#000_10px)] lg:[mask-image:none] lg:flex-col lg:gap-1 lg:overflow-visible lg:p-0">
              {diet && (
                <button onClick={() => setDiet("")} aria-label={t("clearFilter", { f: dietLabel })} className="flex shrink-0 items-center gap-1 rounded-full px-3 py-2 fs-14 font-semibold text-white" style={{ background: color }}>
                  {dietLabel} <Icon name="close" size={14} stroke={2.4} />
                </button>
              )}
              {tabs.map((t) => (
                <button key={t.id} data-tab={t.id} onClick={() => { if (!searching) return goTo(t.id); closeSearch(false); setTimeout(() => goTo(t.id), 60); }} aria-current={activeCat === t.id || undefined} className={`aba inline-flex shrink-0 items-center gap-1.5 rounded-full py-2 pl-3 pr-3.5 fs-14 font-semibold transition-colors duration-200 lg:min-h-11 lg:gap-3 lg:rounded-xl lg:px-3.5 lg:text-left lg:fs-15 ${activeCat === t.id ? "bg-ink text-white" : "bg-[#efefeb] text-black/70 hover:bg-[#e6e6e1]"}`}>
                  <Icon name={t.icon as IconName} size={16} stroke={1.9} />
                  {t.name}
                </button>
              ))}
            </div>
          </div>
      </nav>

      <div className={`min-w-0 ${searching ? "min-h-dvh" : ""}`}>
      {items.length === 0 && <p className="px-5 py-16 text-center text-black/55">{t("empty")}</p>}

      {dietOpts.length > 0 && !results && !searching && (
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-5 pb-1 pt-3" role="group" aria-label={t("onlyShow")}>
          <span className="shrink-0 fs-13 font-semibold text-black/60">{t("onlyShow")}</span>
          {dietOpts.map((d) => (
            <button
              key={d.id}
              aria-pressed={diet === d.id}
              onClick={() => { setDiet(diet === d.id ? "" : d.id); window.scrollTo({ top: Math.min(window.scrollY, tabsTop()), behavior: "smooth" }); }}
              className={`shrink-0 rounded-full px-3 py-1.5 fs-13.5 font-semibold ring-1 transition-colors duration-200 ${diet === d.id ? "text-white ring-transparent" : "bg-white text-black/70 ring-black/10"}`}
              style={diet === d.id ? { background: color } : undefined}
            >
              {d.label}
            </button>
          ))}
        </div>
      )}
      {diet && !results && groups.length === 0 && <p className="px-5 py-12 text-center text-black/55">{t("noneDiet", { f: dietLabel.toLowerCase() })}</p>}

      {round && !results && !searching && (
        <section className="animate-enter mx-5 mt-5 rounded-3xl p-4 ring-1 ring-black/[0.07]" style={{ background: `${color}12` }} aria-label={round.kind === "sobremesa" ? t("secondRound") : t("secondRoundDrink")}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="fs-17 font-bold">{round.kind === "sobremesa" ? t("secondRound") : t("secondRoundDrink")}</h2>
            <button onClick={() => { setRoundOff(true); save(`gia:${K}:round`, lastOrder?.id ?? ""); }} className="shrink-0 fs-13 font-semibold text-black/60">{t("dismiss")}</button>
          </div>
          <div className="mt-3 space-y-2">
            {round.list.map((i) => (
              <SuggestRow key={i.id} item={i} name={name(i)} color={color} t={t} onOpen={() => setDetail(i)} onAdd={(el) => addToCart(i.id, 1, "", false, true, el)} />
            ))}
          </div>
        </section>
      )}

      {searching && !results ? (
        <section className="animate-fade space-y-7 px-5 pt-5" aria-label={t("search")}>
          {recent.length > 0 && (
            <div>
              <div className="flex items-center justify-between"><h2 className="fs-17 font-bold">{t("recentSearch")}</h2><button type="button" onClick={() => { setRecent([]); save(`gia:${K}:buscas`, []); }} className="min-h-10 fs-13.5 font-semibold text-black/60">{t("clearSearch")}</button></div>
              <div className="mt-1.5 flex flex-wrap gap-2">{recent.map((q) => <button key={q} type="button" onClick={() => setQuery(q)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-black/[0.06] px-3.5 fs-14.5 font-semibold"><Icon name="clock" size={15} /> {q}</button>)}</div>
            </div>
          )}
          {featured.length > 0 && (
            <div>
              <h2 className="fs-17 font-bold">{t("featured")}</h2>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {featured.slice(0, 5).map((i) => (
                  <button key={i.id} type="button" onClick={() => setDetail(i)} className="flex min-w-0 items-center gap-3 rounded-2xl bg-white p-2 pr-3.5 text-left ring-1 ring-black/[0.07] active:scale-[0.99]">
                    <Thumb item={i} icon={catIcon.get(i.category_id ?? "")} className="h-12 w-12 shrink-0 rounded-xl" />
                    <span className="min-w-0 flex-1 truncate fs-15 font-semibold">{name(i)}</span>
                    <span className="tnum fs-14 text-black/60">{brl(basePrice(i))}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <h2 className="fs-17 font-bold">{t("allCats")}</h2>
            <div className="mt-2.5 flex flex-wrap gap-2">{groups.map((g) => <button key={g.id} type="button" onClick={() => { closeSearch(false); setTimeout(() => goTo(g.id), 60); }} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-black/[0.06] px-4 fs-15 font-semibold"><Icon name={(CAT_ICON[g.icon] ?? "bowl") as IconName} size={17} /> {g.name}</button>)}</div>
          </div>
        </section>
      ) : results ? (
        <section className="px-5 pt-5">
          <p className="mb-1 fs-13.5 text-black/55" role="status">
            {results.length === 0 ? t("noResults", { q: query.trim() }) : results.length === 1 ? t("oneResult") : t("results", { n: results.length })}
          </p>
          {results.length === 0 && featured.length > 0 && (
            <div className="mt-5">
              <h2 className="mb-2.5 fs-17 font-bold">{t("tryThese")}</h2>
              <div className="space-y-2">{featured.slice(0, 4).map((i) => <SuggestRow key={i.id} item={i} name={name(i)} color={color} t={t} onOpen={() => setDetail(i)} onAdd={(el) => addToCart(i.id, 1, "", false, false, el)} />)}</div>
            </div>
          )}
          <div className={results.length ? LISTA[vista] : "hidden"}>
            {results.map((i) => (
              <Row key={i.id} vista={vista} icon={catIcon.get(i.category_id ?? "")} item={i} lang={lang} t={t} sub={byId.get(i.substitute_id ?? "")} color={color} qty={qtyOf(i.id)} paused={paused} onOpen={() => { remember(); setDetail(i); }} onOpenSub={(x) => setDetail(x)} onAdd={(el) => { remember(); addToCart(i.id, 1, "", false, false, el); }} />
            ))}
          </div>
        </section>
      ) : (
        <>
          {offers.length > 0 && (
            <section id="ofertas" data-cat="ofertas" className="scroll-mt-20 pt-6" aria-label={t("offersTab")}>
              <SectionTitle icon="tag" title={t("offersTitle")} sub={t("offersSub")} color={color} className="px-5" />
              <div className="no-scrollbar mt-3 flex snap-x scroll-px-5 items-start gap-3 overflow-x-auto px-5 pb-1">
                {offers.map((i) => {
                  const off = Math.round((1 - basePrice(i) / i.price_cents) * 100);
                  return (
                    <button key={i.id} onClick={() => setDetail(i)} className="group w-[44%] max-w-[200px] shrink-0 snap-start text-left transition active:scale-[0.98]">
                      <span className="relative block overflow-hidden rounded-[20px]">
                        <Thumb item={i} icon={catIcon.get(i.category_id ?? "")} className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.04]" />
                        {off > 0 && <span className="tnum absolute left-2 top-2 rounded-full bg-[#b3261e] px-2 py-1 fs-12.5 font-extrabold text-white shadow-sm">-{off}%</span>}
                        {i.model && <Chip3D label={t("in3d")} className="absolute bottom-2 right-2" />}
                      </span>
                      <span className="mt-2 line-clamp-2 fs-14.5 font-bold leading-tight">{name(i)}</span>
                      {i.caption && <span className="mt-0.5 line-clamp-2 fs-12.5 text-black/60">{i.caption}</span>}
                      <span className="mt-0.5 flex items-baseline gap-1.5">
                        <span className="tnum fs-15 font-bold" style={{ color: "var(--accent-ink)" }}>{brl(basePrice(i))}</span>
                        <span className="tnum fs-12.5 text-black/55 line-through">{brl(i.price_cents)}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {usuals.length > 0 && (
            <section id="sempre" data-cat="sempre" className="scroll-mt-20 pt-6">
              <h2 className="px-5 fs-21 font-extrabold">{t("again")}</h2>
              <p className="px-5 fs-13.5 text-black/55">{t("againSub")}</p>
              <div className="no-scrollbar mt-3 flex snap-x scroll-px-5 items-start gap-3 overflow-x-auto px-5 pb-1">
                {usuals.map((i) => (
                  <div key={i.id} className="w-[38%] max-w-[170px] shrink-0 snap-start">
                    <div className="relative">
                      <button onClick={() => setDetail(i)} aria-label={name(i)} className="group block w-full overflow-hidden rounded-[20px] transition active:scale-[0.98]">
                        <Thumb item={i} icon={catIcon.get(i.category_id ?? "")} className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.04]" />
                      </button>
                      {favs.includes(i.id) && <Icon name="heart" size={18} filled className="pointer-events-none absolute left-2.5 top-2.5 text-white drop-shadow" />}
                      {!paused && (
                        <button
                          key={qtyOf(i.id)}
                          onClick={(e) => addToCart(i.id, 1, "", false, false, e.currentTarget)}
                          aria-label={t("addAria", { name: name(i) })}
                          className={`absolute bottom-[-6px] right-[-6px] grid h-9 min-w-9 place-items-center rounded-full px-2 text-white shadow-md ring-2 ring-white transition-transform active:scale-90 ${qtyOf(i.id) ? "animate-bump" : ""}`}
                          style={{ background: qtyOf(i.id) ? "#172033" : color }}
                        >
                          {qtyOf(i.id) ? <span className="tnum fs-13.5 font-bold">{qtyOf(i.id)}</span> : <Icon name="plus" size={17} stroke={2.4} />}
                        </button>
                      )}
                    </div>
                    <button onClick={() => setDetail(i)} className="block w-full text-left">
                      <span className="mt-2 line-clamp-2 pr-1 fs-14.5 font-bold leading-tight">{name(i)}</span>
                      <span className="tnum mt-0.5 block fs-14 font-semibold" style={{ color: "var(--accent-ink)" }}>{brl(basePrice(i))}</span>
                      {hist[i.id] > 0 && <span className="block fs-12.5 text-black/60">{t("orderedTimes", { n: hist[i.id] })}</span>}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {forNow.length > 0 && (
            <section id="agora" data-cat="agora" className="scroll-mt-20 pt-6">
              <h2 className="px-5 fs-21 font-extrabold">{t(`now_${daypart}` as "now_almoco")}</h2>
              <div className="no-scrollbar mt-3 flex snap-x scroll-px-5 items-start gap-3 overflow-x-auto px-5 pb-1">
                {forNow.map((i) => (
                  <button key={i.id} onClick={() => setDetail(i)} className="group w-[38%] max-w-[170px] shrink-0 snap-start text-left transition active:scale-[0.98]">
                    <span className="relative block overflow-hidden rounded-[20px]">
                      <Thumb item={i} icon={catIcon.get(i.category_id ?? "")} className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.04]" />
                      {i.model && <Chip3D label={t("in3d")} className="absolute left-2 top-2" />}
                    </span>
                    <span className="mt-2 line-clamp-2 fs-14.5 font-bold leading-tight">{name(i)}</span>
                    <span className="tnum mt-0.5 block fs-14 font-semibold" style={{ color: "var(--accent-ink)" }}>{brl(basePrice(i))}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {featured.length > 0 && (
            <section id="destaques" data-cat="destaques" className="scroll-mt-20 pt-6">
              <h2 className="px-5 fs-21 font-extrabold">{t("featured")}</h2>
              <div className="no-scrollbar mt-3 flex snap-x scroll-px-5 items-start gap-3 overflow-x-auto px-5 pb-1">
                {featured.map((i) => (
                  <button key={i.id} onClick={() => setDetail(i)} className="group relative w-[46%] max-w-[210px] shrink-0 snap-start overflow-hidden rounded-[22px] text-left shadow-[0_14px_30px_-20px_rgba(29,26,22,0.6)] transition active:scale-[0.98]">
                    <Thumb item={i} icon={catIcon.get(i.category_id ?? "")} className="aspect-[4/5] w-full transition-transform duration-500 group-hover:scale-[1.04]" />
                    {i.model && <Chip3D label={t("in3d")} className="absolute left-2.5 top-2.5" />}
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/45 to-transparent p-3 pt-10 text-white">
                      <span className="line-clamp-2 font-display fs-16 font-bold leading-tight">{name(i)}</span>
                      {i.caption && <span className="mt-0.5 line-clamp-2 fs-12.5 text-white/80">{i.caption}</span>}
                      <span className="tnum mt-0.5 block fs-14 font-semibold">{brl(basePrice(i))}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {groups.map((g) => (
            <section key={g.id} id={`cat-${g.id}`} data-cat={g.id} className="scroll-mt-20 px-5 pt-9">
              <SectionTitle icon={CAT_ICON[g.icon] ?? "bowl"} title={g.name} sub={(g.items.length === 1 ? t("oneItem") : t("nItems", { n: g.items.length }))} color={color} />
              <div className={LISTA[vista]}>
                {g.items.map((i) => (
                  <Row key={i.id} vista={vista} icon={g.icon} item={i} lang={lang} t={t} sub={byId.get(i.substitute_id ?? "")} color={color} qty={qtyOf(i.id)} paused={paused} onOpen={() => setDetail(i)} onOpenSub={(x) => setDetail(x)} onAdd={(el) => addToCart(i.id, 1, "", false, false, el)} />
                ))}
              </div>
            </section>
          ))}
        </>
      )}

      </div>
      {!paused && !totem && (
        <aside aria-label={t("seeOrder")} className="painel-vidro sticky top-4 mt-6 hidden max-h-[calc(100dvh-2rem)] flex-col self-start rounded-[26px] bg-white p-4 ring-1 ring-black/[0.08] xl:flex">
          <h2 className="fs-19 font-extrabold">{t("yourOrder")}</h2>
          {count === 0 ? <p className="mt-1.5 fs-14.5 leading-snug text-black/60">{t("emptyOrder")}</p> : (
            <>
              <ul className="mt-2 min-h-0 flex-1 divide-y divide-line overflow-y-auto pr-px">
                {cart.map((l, k) => { const it = byId.get(l.itemId), h = byId.get(l.half ?? ""); if (!it?.available || (l.half && !h?.available)) return null; return (
                  <li key={k} className="flex items-center gap-3 py-3">
                    <span className="min-w-0 flex-1"><span className="line-clamp-2 fs-14.5 font-semibold leading-tight">{lineName(it, h, lang)}</span><span className="tnum fs-13.5 text-black/60">{brl(unitOf(it, l.opts, h) * l.qty)}</span></span>
                    <Stepper qty={l.qty} onChange={(q) => (q < 1 ? removeLine(k) : setCart((c) => c.map((x, n) => (n === k ? { ...x, qty: q } : x))))} />
                  </li>
                ); })}
              </ul>
              <button data-bag onClick={() => setCartOpen(true)} className="mt-3 flex h-[52px] shrink-0 items-center justify-between rounded-2xl px-4 fs-15 font-bold text-white transition active:scale-[0.99]" style={{ background: color }}><span>{t("seeOrder")}</span><span className="tnum">{brl(subtotal)}</span></button>
            </>
          )}
        </aside>
      )}
      </div>

      <p className="px-5 pb-2 pt-12 text-center fs-12 text-black/60">
        {t("by")} <a href="/" className="font-semibold underline">Visatto</a> · <a href="/privacidade" className="underline-offset-2 hover:underline">{t("privacy")}</a>
      </p>

      {/* Barra inferior: chamar, conta e o pedido, sempre no mesmo lugar e sem tampar os pratos */}
      {(canCall || data.waiter || (!paused && count > 0) || (liveOn && topGone)) && (
        <div className={`fixed inset-x-0 bottom-0 z-20 mx-auto max-w-2xl border-t border-line bg-white/95 px-3 md:rounded-t-[24px] md:border-x lg:bottom-5 lg:w-fit lg:min-w-[300px] lg:rounded-[24px] lg:border-b lg:pb-2 lg:shadow-[0_18px_44px_-18px_rgba(23,32,51,0.5)] ${canCall || data.waiter || (liveOn && topGone) ? "" : "xl:hidden"} pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur`}>
          {liveOn && topGone && (
            <a href={`/r/${slug}/pedido/${lastOrder!.id}`} className={`animate-enter flex min-h-10 items-center gap-2.5 px-2 fs-14 ${canCall || data.waiter || (!paused && count > 0) ? "mb-1.5 border-b border-line pb-1.5" : ""}`}>
              <span aria-hidden className="relative grid h-3 w-3 shrink-0 place-items-center"><i className="absolute inset-0 animate-ping rounded-full opacity-50" style={{ background: color }} /><i className="h-2.5 w-2.5 rounded-full" style={{ background: color }} /></span>
              <span className="min-w-0 flex-1 truncate"><b>#{lastOrder!.number} · {liveTitle(live!.status, live!.kind)}</b>{live!.ready ? <span className="text-black/60"> · {liveSub}</span> : null}</span>
              <Icon name="right" size={16} className="text-black/45" />
            </a>
          )}
          <div className="flex items-center gap-1.5">
            {canCall && (
              <button onClick={() => setCallOpen(true)} aria-label={t("callAria")} className={`flex h-[52px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl fs-12 font-semibold text-black/75 active:bg-black/[0.05] ${count > 0 && !paused ? "shrink-0 xl:flex-1" : "flex-1"}`}>
                <Icon name="bell" size={21} /> {t("barCall")}
              </button>
            )}
            {canCall && (
              <button onClick={() => (table.trim() ? window.location.assign(`/r/${slug}/conta?mesa=${encodeURIComponent(table.trim())}`) : setCallOpen(true))} aria-label={t("askBill")} className={`flex h-[52px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl fs-12 font-semibold text-black/75 active:bg-black/[0.05] ${count > 0 && !paused ? "shrink-0 xl:flex-1" : "flex-1"}`}>
                <Icon name="receipt" size={21} /> {t("barBill")}
              </button>
            )}
            {data.waiter && (
              <button onClick={() => setChatOpen(true)} aria-label={`Falar com ${r.ai_name}`} className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-xl">
                <Icon name="chat" size={22} />
              </button>
            )}
            {!paused && count > 0 && (
              <button
                key={count}
                data-bag
                onClick={() => setCartOpen(true)}
                className="animate-bump flex h-[52px] min-w-0 flex-1 xl:hidden items-center justify-between gap-2 rounded-2xl px-3.5 fs-15 font-bold text-white transition active:scale-[0.99]"
                style={{ background: color }}
              >
                <span className="flex min-w-0 items-center gap-2.5 whitespace-nowrap">
                  <span className="relative"><Icon name="bag" size={21} /><span aria-hidden className="tnum absolute -right-2 -top-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-white px-1 fs-11 font-extrabold text-[#172033]">{count}</span></span>
                  <span className="sr-only">{t("viewOrder", { n: count })}</span>
                  <span aria-hidden className="truncate pl-1">{t("seeOrder")}</span>
                </span>
                <span className="tnum">{brl(subtotal)}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {allCats && (
        <Sheet label={t("allCats")} onClose={() => setAllCats(false)}>
          <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5"><h2 className="font-display fs-24 font-extrabold">{t("allCats")}</h2><CloseButton onClick={() => setAllCats(false)} /></div>
          <div className="grid grid-cols-2 gap-3 overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:grid-cols-3">
            {groups.map((g) => (
              <button key={g.id} type="button" onClick={() => { setAllCats(false); setTimeout(() => goTo(g.id), 60); }} className="group relative overflow-hidden rounded-[22px] text-left transition active:scale-[0.98]">
                <Thumb item={g.items.find((i) => i.image && i.photo_mode !== "none") ?? g.items[0]} icon={g.icon} className="aspect-[4/3] w-full" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#000000d0] to-transparent p-3 pt-9 text-white"><span className="line-clamp-2 font-display fs-17 font-bold leading-tight">{g.name}</span><span className="block fs-13 text-white/90">{(g.items.length === 1 ? t("oneItem") : t("nItems", { n: g.items.length }))}</span></span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {buildOpen && (
        <MontarSheet
          items={items}
          categories={categories}
          lang={lang}
          t={t}
          color={color}
          onClose={() => setBuildOpen(false)}
          onOpen={(x) => { setBuildOpen(false); setDetail(x); }}
          onSee={(list) => setTogether({ title: t("seeTable"), sub: t("seeAllSub"), list })}
          onAdd={(list) => { list.forEach((l) => addToCart(l.item.id, l.qty, "", false, true)); setBuildOpen(false); setCartOpen(true); flash(t("buildDone")); }}
        />
      )}
      {bookOpen && (
        <ReservarSheet slug={slug} r={r} lang={lang} t={t} color={color} onClose={() => setBookOpen(false)} onDone={(m) => { booking.set(m); setBookOpen(false); flash(t("bkSent")); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
      )}
      {totem && (
        <Totem
          t={t}
          color={color}
          name={r.name}
          cover={r.cover_url}
          order={totemOrder}
          onReset={() => {
            setCart([]); setDetail(null); setEditLine(null); setCartOpen(false); setBuildOpen(false); setCallOpen(false); setSearching(false); setQuery(""); setDiet(""); setBig(false); setTotemOrder(null); setLastOrder(null); setFavs([]); setHist({}); setCard(null); setLangState("pt");
            // o próximo cliente não pode ver nome, telefone nem pedidos de quem usou antes
            setRecent([]); for (const k of ["gia:customer", "gia:addr", "gia:lang", `gia:${K}:cart`, `gia:${K}:last`, `gia:${K}:hist`, `gia:${K}:fav`, `gia:${K}:round`, `gia:${K}:buscas`, "gia:lang-em-uso"]) try { localStorage.removeItem(k); } catch {}
            window.scrollTo({ top: 0 });
          }}
        />
      )}
      {wifiOpen && wifi && <WifiSheet name={wifi.name} pass={wifi.pass} t={t} onClose={() => setWifiOpen(false)} />}

      {toast && (
        <div role="status" className="animate-pop fixed inset-x-0 top-4 z-50 mx-auto flex w-fit max-w-[88%] items-center gap-2 rounded-full bg-ink px-4 py-2.5 fs-14 font-semibold text-white shadow-lg">
          {!undo && <Icon name="check" size={16} stroke={2.4} />}
          <span className="truncate">{toast}</span>
          {undo && <button type="button" onClick={() => { undo(); setToast(""); setUndo(null); }} className="-my-2 -mr-2 min-h-10 shrink-0 rounded-full px-3 fs-14 font-bold underline underline-offset-2">{t("undo")}</button>}
        </div>
      )}

      {detail && (
        <ItemSheet
          key={detail.id}
          item={byId.get(detail.id) ?? detail}
          enter={side}
          near={editLine ? {} : around(detail)}
          onGo={(x, d) => { setSide(d); setDetail(x); }}
          lang={lang}
          t={t}
          color={color}
          paused={paused}
          sub={byId.get((byId.get(detail.id) ?? detail).substitute_id ?? "")}
          goesWith={suggestFor([detail.id], 3, cart.map((l) => l.itemId))}
          onTrack={(type) => track(type, detail.id)}
          surface={r.surface}
          kind={kindOf((byId.get(detail.id) ?? detail).category_id)}
          onPhoto={async (el) => {
            try {
              const fundo = r.surface && r.surface !== "lisa" ? (SUPERFICIES.find((s) => s.id === r.surface)!.fundo.match(/#[0-9a-f]{6}/gi) as string[]) : ["#fbf6ee", "#efe6d9", "#cdbfac"];
              const b = await (await import("@/components/DishViewer")).cena3d()!.foto(el, { nome: name(detail), preco: brl(basePrice(byId.get(detail.id) ?? detail)), casa: r.name, cor: color, fundo });
              const file = new File([b], `${norm(name(detail)).replace(/[^a-z0-9]+/g, "-")}.jpg`, { type: "image/jpeg" });
              if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `${name(detail)} · ${r.name}\n${window.location.origin}/r/${slug}?prato=${detail.id}` });
              else { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
            } catch (e: any) { if (e?.name !== "AbortError") flash(t("photoFail")); }
          }}
          totem={totem}
          arItems={arList(byId.get(detail.id) ?? detail)}
          onArAdd={(id) => addToCart(id, 1, "", false, id !== detail.id)}
          onArExit={(id) => { const x = byId.get(id); if (x && id !== detail.id) { setEditLine(null); setDetail(x); } }}
          fav={favs.includes(detail.id)}
          onFav={() => toggleFav(detail.id)}
          onShare={async () => {
            // link direto do prato (abre o cardápio já com o prato e o 3D), sem a mesa
            const url = `${window.location.origin}/r/${slug}?prato=${detail.id}`;
            const title = `${name(detail)} · ${r.name}`;
            try {
              if (navigator.share) await navigator.share({ title, text: t("shareText", { name: name(detail) }), url });
              else { await navigator.clipboard.writeText(url); flash(t("linkCopied")); }
            } catch {}
          }}
          initial={editLine && editLine.line.itemId === detail.id ? { qty: editLine.line.qty, notes: editLine.line.notes, picks: editLine.line.opts, half: editLine.line.half } : undefined}
          onClose={() => {
            setDetail(null);
            setSide("");
            if (editLine) {
              setEditLine(null);
              setCartOpen(true);
            }
          }}
          onOpen={(x) => { setEditLine(null); setSide(""); setDetail(x); }}
          onAddPair={(id) => addToCart(id, 1, "", false, true)}
          halves={items.filter((o) => podeMeio(byId.get(detail.id) ?? detail, o, !!categories.find((c) => c.id === detail.category_id)?.half))}
          sizes={((byId.get(detail.id) ?? detail).sizes ?? []).map((id) => byId.get(id)!).filter((x) => x?.model)}
          onInvite={totem || equipe || previa ? undefined : () => setInvite({ item: byId.get(detail.id) ?? detail })}
          onCompare={(o) => { const me = byId.get(detail.id) ?? detail; setTogether({ title: t("cmp"), sub: t("cmpSub"), list: [me, o].map((x) => ({ glb: x.model!.glb, nome: name(x) })) }); }}
          onAdd={(qty, notes, opts, half) => {
            if (editLine && editLine.line.itemId === detail.id) {
              const o = opts && Object.keys(opts).length ? opts : undefined;
              setCart((c) => c.map((l, i) => (i === editLine.idx ? { ...l, qty, notes, opts: o, half } : l)));
              setEditLine(null);
              setDetail(null);
              setCartOpen(true);
              flash(t("saveChange"));
              return;
            }
            addToCart(detail.id, qty, notes, false, false, null, opts ?? {}, half);
            setDetail(null);
            setSide("");
          }}
        />
      )}

      {chatOpen && data.waiter && (
        <Waiter
          slug={slug}
          r={r}
          color={color}
          chat={chat}
          setChat={setChat}
          cart={cart}
          channel={channel}
          table={table}
          sessionId={sessionId}
          byId={byId}
          catName={catName}
          onClose={() => setChatOpen(false)}
          onAction={(a) => {
            if (a.type === "add") addToCart(a.itemId, a.qty, a.notes || "", true);
            if (a.type === "remove") setCart((c) => c.filter((l) => l.itemId !== a.itemId));
            if (a.type === "call") flash(t("serverComing", { t: table || "" }));
          }}
          onAddCard={(id) => addToCart(id, 1, "", true)}
          onOpenItem={(id) => {
            const it = byId.get(id);
            if (it) {
              setChatOpen(false);
              setDetail(it);
            }
          }}
          onOpenCart={() => {
            setChatOpen(false);
            setCartOpen(true);
          }}
        />
      )}

      {callOpen && (
        <CallSheet slug={slug} t={t} table={table} setTable={setTable} onClose={() => setCallOpen(false)} onDone={(msg) => { setCallOpen(false); flash(msg); }} />
      )}

      {cartOpen && (
        <CartSheet
          slug={slug}
          r={r}
          t={t}
          lang={lang}
          color={color}
          cart={cart}
          setCart={setCart}
          onRemove={removeLine}
          byId={byId}
          suggestions={suggestFor(lines.map((l) => l.itemId), 3)}
          onAddSuggestion={(id) => addToCart(id, 1, "", false, true)}
          onOpenItem={(x) => { setCartOpen(false); setDetail(x); }}
          onSeeAll={(() => {
            const list = lines.filter((l) => byId.get(l.itemId)?.model && (!l.half || byId.get(l.half)?.model)).map((l) => { const a = byId.get(l.itemId)!, b = byId.get(l.half ?? ""); return { glb: a.model!.glb, meia: b?.model?.glb, nome: lineName(a, b, lang), qtd: l.qty }; });
            return list.reduce((n, x) => n + x.qtd, 0) >= 2 ? () => setTogether({ title: t("seeAll"), sub: t("seeAllSub"), list }) : undefined;
          })()}
          onEdit={(idx) => {
            const l = cart[idx];
            const it = l && byId.get(l.itemId);
            if (!it) return;
            setCartOpen(false);
            setEditLine({ idx, line: l });
            setDetail(it);
          }}
          channel={channel}
          setChannel={setChannel}
          fromQr={fromQr}
          totem={totem}
          table={table}
          setTable={setTable}
          subtotal={subtotal}
          onClose={() => setCartOpen(false)}
          onDone={(id, number) => {
            leavingPage();
            setCart([]);
            save(`gia:${K}:cart`, []);
            save(`gia:${K}:last`, { id, number, at: Date.now(), channel, itemIds: lines.map((l) => l.itemId) });
            const h = { ...hist };
            for (const l of lines) h[l.itemId] = (h[l.itemId] ?? 0) + 1;
            save(`gia:${K}:hist`, h);
            if (equipe) return router.push("/painel");
            if (totem) { setCartOpen(false); setTotemOrder(number); return; }
            if (previa) { setCartOpen(false); flash("Pedido de teste enviado. No seu restaurante, ele chega no painel."); return; }
            router.push(`/r/${slug}/pedido/${id}`);
          }}
        />
      )}

      {!equipe && !totem && <FilaAviso slug={slug} color={color} />}

      {/* por cima da sacola e do prato aberto */}
      {invite && <ConvidarSheet slug={slug} prato={invite.item.id} nome={name(invite.item)} casa={r.name} color={color} t={t} inicial={invite.dia ? { dia: invite.dia, hora: invite.hora ?? "" } : undefined} onClose={() => setInvite(null)} />}
      {together && <JuntosSheet {...together} t={t} color={color} surface={r.surface} ar={!totem} onClose={() => setTogether(null)} />}
    </main>
  );
}

/** como os pratos se arrumam em cada interface */
const LISTA: Record<Vista, string> = {
  lista: "lista mt-1 divide-y divide-line md:grid md:grid-cols-2 md:gap-x-10 md:divide-y-0 lg:gap-x-8",
  revista: "lista mt-3 divide-y divide-line md:grid md:grid-cols-2 md:gap-x-12 md:divide-y-0",
  grade: "mt-4 grid grid-cols-2 gap-x-3.5 gap-y-7 md:grid-cols-3 2xl:grid-cols-4",
  foto: "mt-4 grid gap-8 md:grid-cols-2 md:gap-x-5",
};

/** Barrinha das etapas do pedido (recebido, preparo, pronto, entregue). */
function Andamento({ status, color }: { status: string; color: string }) {
  const k = status === "novo" ? 1 : status === "preparo" ? 2 : 3;
  return <span aria-hidden className="mt-2 grid grid-cols-4 gap-1">{[1, 2, 3, 4].map((n) => <i key={n} className={`h-1.5 rounded-full ${n === k ? "animate-pulse" : ""}`} style={{ background: n <= k ? color : "rgb(127 127 127 / .25)" }} />)}</span>;
}

function Row({ item: i, lang, t, sub, color, qty, paused, onOpen, onOpenSub, onAdd, icon, vista = "lista" }: { vista?: Vista; item: MenuItem; lang: Lang; t: T; sub?: MenuItem; color: string; qty: number; paused: boolean; onOpen: () => void; onOpenSub: (x: MenuItem) => void; onAdd: (el: Element) => void; icon?: string }) {
  const { name, description } = tr(i, lang);
  const noPhoto = i.photo_mode === "none";
  const tags = [...(i.tags.includes("combo") ? ["combo"] : []), ...i.tags.filter((x) => x !== "combo" && x !== "mais pedido")];
  const selos = (max: number) => (
    <>
      {!i.available && <Pill tone="warn">{i.off_day ? t("onlyDays", { d: nomesDosDias(i.week_days ?? [], lang) }) : t("soldOut")}</Pill>}
      {i.left != null && <Pill tone="warn">{i.left === 1 ? t("lastOne") : t("fewLeft", { n: i.left })}</Pill>}
      {i.available && promoActive(i.promo ?? null, i.price_cents) && <PromoPill item={i} t={t} />}
      {i.available && i.popular && <PopularPill t={t} />}
      {i.serves > 1 && <Pill>{t("serves", { n: i.serves })}</Pill>}
      {tags.slice(0, max).map((tag) => <TagPill key={tag} tag={tag} />)}
    </>
  );
  const mais = (cls: string) => i.available && !paused ? (
    <button key={qty} onClick={(e) => onAdd(e.currentTarget)} aria-label={qty ? `${qty} · ${t("addAria", { name })}` : t("addAria", { name })} className={`grid h-11 min-w-11 place-items-center rounded-full px-2 text-white shadow-md transition-transform active:scale-90 ${qty ? "animate-bump" : ""} ${cls}`} style={{ background: qty ? "#172033" : color }}>
      {qty ? <span className="tnum fs-15 font-bold">{qty}</span> : <Icon name="plus" size={20} stroke={2.4} />}
    </button>
  ) : null;
  const troca = !i.available && sub?.available && (
    <button onClick={() => onOpenSub(sub)} className="mt-2 inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3 py-1.5 text-left fs-13 font-semibold">{t("tryInstead", { name: tr(sub, lang).name })} <Icon name="right" size={14} /></button>
  );
  if (vista === "grade" || vista === "foto") {
    const foto = vista === "foto", forma = foto ? "aspect-[4/3]" : "aspect-square", sem = foto && noPhoto;
    return (
      <div className="relative min-w-0">
        <button onClick={onOpen} className={`group block w-full text-left ${i.available ? "" : "opacity-55"} ${sem ? "pr-14" : ""}`}>
          {!sem && <span className={`relative block overflow-hidden ${foto ? "rounded-[26px]" : "rounded-[20px]"}`}><Thumb item={i} icon={icon} className={`${forma} w-full transition-transform duration-500 group-hover:scale-[1.03]`} />{i.model && <Chip3D label={t("in3d")} className="absolute left-2.5 top-2.5" />}</span>}
          <span className={`block ${sem ? "" : "mt-3"} ${foto ? "sm:flex sm:items-baseline sm:justify-between sm:gap-4" : ""}`}><span className={`line-clamp-3 font-display font-bold leading-tight ${foto ? "fs-21" : "fs-16"}`}>{name}</span>{foto && <span className="mt-1 block shrink-0 sm:mt-0"><PriceTag item={i} color={color} t={t} /></span>}</span>
          {(i.caption || description) && <span className={`mt-1 block leading-snug text-black/60 ${foto ? "line-clamp-2 fs-15" : "line-clamp-2 fs-13.5"}`}>{foto ? description || i.caption : i.caption || description}</span>}
          <span className="mt-2 flex flex-wrap items-center gap-1.5">{!foto && <PriceTag item={i} color={color} t={t} />}{selos(foto ? 3 : 1)}</span>
        </button>
        {/* o botão fica no canto da foto, sem estar dentro do outro botão */}
        <span className={`pointer-events-none absolute inset-x-0 top-0 ${sem ? "h-11" : forma} [&>button]:pointer-events-auto`}>{mais(`absolute ${sem ? "right-0 top-0" : foto ? "bottom-3 right-3 ring-2 ring-white" : "bottom-2 right-2 ring-2 ring-white"}`)}</span>
        {troca}
      </div>
    );
  }
  if (vista === "revista")
    return (
      <div className="relative py-5">
        <div className={`flex items-center gap-4 ${i.available ? "" : "opacity-55"}`}>
          <button onClick={onOpen} className="flex min-w-0 flex-1 items-start gap-4 text-left">
            {!noPhoto && <span className="relative shrink-0"><Thumb item={i} icon={icon} art={0.8} className="h-[78px] w-[78px] rounded-full" />{i.model && <Chip3D label={t("in3d")} className="absolute -bottom-1 left-1/2 -translate-x-1/2" />}</span>}
            <span className="min-w-0 flex-1">
              <span className="block font-display fs-19 font-bold leading-tight">{name}</span>
              {(description || i.caption) && <span className="mt-1 line-clamp-2 fs-14 leading-snug text-black/60">{description || i.caption}</span>}
              <span className="mt-1.5 flex flex-wrap items-center gap-1.5"><PriceTag item={i} color={color} t={t} />{selos(1)}</span>
            </span>
          </button>
          {mais("shrink-0")}
        </div>
        {troca}
      </div>
    );
  return (
    <div className="relative py-4">
      <div className={`relative flex gap-3.5 ${i.available ? "" : "opacity-55"}`}>
        <button onClick={onOpen} className={`flex min-w-0 flex-1 gap-3.5 text-left ${noPhoto ? "pr-12" : ""}`}>
          <span className="min-w-0 flex-1">
            <span className="block font-display fs-17 font-bold leading-snug">{name}</span>
            {i.caption && <span className="mt-0.5 line-clamp-2 fs-13.5 font-semibold leading-snug text-black/75">{i.caption}</span>}
            {description && <span className="mt-1 line-clamp-2 fs-14 leading-snug text-black/60">{description}</span>}
            <span className="mt-2 flex flex-wrap items-center gap-1.5">
              <PriceTag item={i} color={color} t={t} />
              {!i.available && <Pill tone="warn">{i.off_day ? t("onlyDays", { d: nomesDosDias(i.week_days ?? [], lang) }) : t("soldOut")}</Pill>}
              {i.left != null && <Pill tone="warn">{i.left === 1 ? t("lastOne") : t("fewLeft", { n: i.left })}</Pill>}
              {i.available && promoActive(i.promo ?? null, i.price_cents) && <PromoPill item={i} t={t} />}
              {i.available && i.popular && <PopularPill t={t} />}
              {i.serves > 1 && <Pill>{t("serves", { n: i.serves })}</Pill>}
              {tags.slice(0, i.model ? 2 : 3).map((tag) => <TagPill key={tag} tag={tag} />)}
            </span>
          </span>
          {!noPhoto && (
            <span className="relative shrink-0">
              <Thumb item={i} icon={icon} art={0.8} className="h-[112px] w-[112px] rounded-[22px]" />
              {i.model && <Chip3D label={t("in3d")} className="absolute left-1.5 top-1.5" />}
            </span>
          )}
        </button>
        {i.available && !paused && (
          <button
            key={qty}
            onClick={(e) => onAdd(e.currentTarget)}
            aria-label={qty ? `${qty} · ${t("addAria", { name })}` : t("addAria", { name })}
            className={`absolute bottom-[-6px] right-[-6px] grid h-10 min-w-10 place-items-center rounded-full px-2 text-white shadow-md ring-2 ring-white transition-transform active:scale-90 ${qty ? "animate-bump" : ""}`}
            style={{ background: qty ? "#172033" : color }}
          >
            {qty ? <span className="tnum fs-14 font-bold">{qty}</span> : <Icon name="plus" size={18} stroke={2.4} />}
          </button>
        )}
      </div>
      {!i.available && sub?.available && (
        <button onClick={() => onOpenSub(sub)} className="mt-2 inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3 py-1.5 fs-13 font-semibold">
          {t("tryInstead", { name: tr(sub, lang).name })} <Icon name="right" size={14} />
        </button>
      )}
    </div>
  );
}

/** Linha compacta de sugestão: foto pequena, nome, preço e botão de adicionar. */
function SuggestRow({ item, name, color, t, onOpen, onAdd }: { item: MenuItem; name: string; color: string; t: T; onOpen: () => void; onAdd: (el: Element) => void }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-2 pr-2.5 ring-1 ring-black/[0.06]">
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <Thumb item={item} className="h-12 w-12 shrink-0 rounded-xl" />
        <span className="min-w-0">
          <span className="block truncate fs-14.5 font-semibold">{name}</span>
          <span className="tnum fs-13.5 text-black/60">{brl(basePrice(item))}</span>
        </span>
      </button>
      <button type="button" onClick={(e) => onAdd(e.currentTarget)} aria-label={t("addAria", { name })} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white transition-transform active:scale-90" style={{ background: color }}>
        <Icon name="plus" size={17} stroke={2.4} />
      </button>
    </div>
  );
}

const ACAO = "flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl bg-black/[0.05] px-1 text-center fs-12.5 font-semibold leading-tight text-black/75 transition active:scale-[0.97] disabled:opacity-50";

function ItemSheet({
  item,
  lang,
  t,
  color,
  paused,
  sub,
  goesWith,
  enter,
  near,
  onGo,
  halves,
  sizes,
  onCompare,
  onInvite,
  onClose,
  onOpen,
  onAdd,
  onAddPair,
  onTrack,
  surface,
  kind,
  onPhoto,
  totem,
  arItems,
  onArAdd,
  onArExit,
  fav,
  onFav,
  onShare,
  initial,
}: {
  item: MenuItem;
  lang: Lang;
  t: T;
  color: string;
  paused: boolean;
  sub?: MenuItem;
  goesWith: MenuItem[];
  enter: "" | "next" | "prev";
  /** prato anterior e próximo da mesma parte do cardápio */
  near: { prev?: MenuItem; next?: MenuItem };
  onGo: (x: MenuItem, d: "next" | "prev") => void;
  /** sabores para fazer meio a meio com este */
  halves: MenuItem[];
  sizes: MenuItem[];
  onCompare: (o: MenuItem) => void;
  onInvite?: () => void;
  onClose: () => void;
  onOpen: (x: MenuItem) => void;
  onAdd: (qty: number, notes: string, opts?: Picks, half?: string) => void;
  onAddPair: (id: string) => void;
  onTrack: (type: "view3d" | "ar") => void;
  surface?: PublicRestaurant["surface"];
  kind: Kind;
  onPhoto: (el: HTMLElement) => Promise<void>;
  totem?: boolean;
  arItems?: { id: string; name: string; price_cents: number; glb: string; image?: string; canAdd: boolean }[];
  onArAdd: (id: string) => void;
  onArExit: (id: string) => void;
  fav: boolean;
  onFav: () => void;
  onShare: () => void;
  /** editando um item do carrinho: começa com o que a pessoa já tinha escolhido */
  initial?: { qty: number; notes: string; picks?: Picks; half?: string };
}) {
  const [qty, setQty] = useState(initial?.qty ?? 1);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [picks, setPicks] = useState<Picks>(initial?.picks ?? {});
  const [tried, setTried] = useState(false);
  const groups = item.options ?? [];
  const [halfErr, setHalfErr] = useState("");
  const [halfOn, setHalfOn] = useState(Boolean(initial?.half));
  const [halfId, setHalfId] = useState(initial?.half ?? "");
  const half = halfOn ? halves.find((h) => h.id === halfId) : undefined;
  const priced = half ? precoMeio(item, half, picks) : priceWith(item, picks);
  const unit = priced.ok ? priced.unit : half ? Math.floor((basePrice(item) + basePrice(half)) / 2) : basePrice(item);
  const both3d = item.model && half?.model;
  const join = useMontar(both3d ? `${item.id}+${half!.id}` : "", both3d ? () => import("@/lib/juntar").then((j) => j.meioAMeio(item.model!.glb, half!.model!.glb)) : null);
  const missing = groups.find((g) => (picks[g.id]?.length ?? 0) < g.min);
  function toggle(gid: string, cid: string, max: number) {
    setPicks((p) => {
      const cur = p[gid] ?? [];
      if (max === 1) return { ...p, [gid]: [cid] };
      if (cur.includes(cid)) return { ...p, [gid]: cur.filter((x) => x !== cid) };
      if (cur.length >= max) return p;
      return { ...p, [gid]: [...cur, cid] };
    });
  }
  function add() {
    if (missing) {
      setTried(true);
      document.getElementById(`grp-${missing.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    // o outro sabor não tem o tamanho escolhido
    if (half && !priced.ok) return setHalfErr(priced.error);
    onAdd(qty, notes.trim(), priced.ok ? priced.picks : {}, half?.id);
  }
  // o 3D é a estrela: ocupa mais tela onde cabe
  const [alto] = useState(() => (window.innerWidth >= 768 ? Math.round(Math.min(460, window.innerHeight * 0.52)) : Math.round(Math.min(350, Math.max(270, window.innerHeight * 0.38)))));
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [shooting, setShooting] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  // recados rápidos para a cozinha, conforme o tipo do prato
  const meat = /hamb|burg|\bx-|bife|picanha|\bfil[eé] |ancho|steak/i.test(`${item.name} ${item.description}`) && !/pizza|lasanha/i.test(item.name);
  const askPoint = meat && !groups.some((g) => /ponto/i.test(g.name));
  const quick = (kind === "bebida" ? ["n_gelo", "n_acucar"] : kind === "sobremesa" ? ["n_talher", "n_dividir"] : [...(askPoint ? ["n_mal", "n_ponto", "n_bem"] : []), "n_cebola", ...(meat ? ["n_salada"] : ["n_sal"]), "n_molho", ...(meat ? [] : ["n_picante", "n_dividir"])]) as ("n_gelo" | "n_acucar")[];
  const parts = notes.split(",").map((x) => x.trim()).filter(Boolean);
  const tapNote = (s: string) => setNotes(parts.some((x) => x.toLowerCase() === s.toLowerCase()) ? parts.filter((x) => x.toLowerCase() !== s.toLowerCase()).join(", ") : [...parts, s].join(", ").slice(0, 200));
  const [view, setView] = useState<"3d" | "foto">(item.model ? "3d" : "foto");
  const [added, setAdded] = useState<string[]>([]);
  // a lista fica parada enquanto a folha está aberta (o item adicionado vira "no pedido", não some)
  const [pairsList] = useState(goesWith);
  const { name, description } = tr(item, lang);
  const allergens = [...new Set([...(item.allergens ?? []), ...(half?.allergens ?? [])])];
  const knows = item.allergens_known && (!half || half.allergens_known);
  return (
    <Sheet onClose={onClose} label={name} wide enter={enter}>
      <CloseButton onClick={onClose} className="absolute right-5 top-5 z-10 !hidden md:!grid" />
      <div className="overflow-y-auto md:grid md:min-h-0 md:flex-1 md:grid-cols-[1.08fr_1fr] md:overflow-hidden">
        <div className="relative md:overflow-y-auto md:pb-4">
          {both3d && view === "3d" ? (
            <div ref={stage} className="p-3 pb-0">
              {join.m ? <DishViewer key={join.m.glb} model={join.m} alt={`${name} / ${tr(half!, lang).name}`} color={color} height={alto} lang={lang} hideDims hot orbit="0deg 50deg 94%" surface={surface} showArButton={!totem} onEvent={onTrack} arText={{ searching: t("arSearching"), hint: t("arHint"), drag: t("arDrag"), top: t("viewTop"), side: t("viewSide"), close: t("viewClose"), inside: t("inside") }} /> : <Montando t={t} err={join.err} />}
            </div>
          ) : item.model && view === "3d" ? (
            <div ref={stage} className="p-3 pb-0">
              <DishViewer
                surface={surface}
                showArButton={!totem}
                model={item.model}
                poster={item.image || undefined}
                alt={name}
                color={color}
                height={alto}
                lang={lang}
                onEvent={onTrack}
                hideDims
                arItems={arItems}
                arId={item.id}
                onArAdd={onArAdd}
                onArExit={onArExit}
                arText={{ searching: t("arSearching"), hint: t("arHint"), drag: t("arDrag"), add: t("arAdd"), added: t("arAdded"), others: t("arOthers"), loading: t("arLoading"), top: t("viewTop"), side: t("viewSide"), close: t("viewClose"), inside: t("inside") }}
                arTitle={name}
                arSubtitle={brl(basePrice(item))}
                arAction={!paused && item.available && !hasRequired(groups) ? t("addToOrder") : undefined}
                onArAction={!paused && item.available && !hasRequired(groups) ? () => onAdd(1, "", {}) : undefined}
              />
            </div>
          ) : item.photo_mode === "none" ? (
            <div className="h-[76px]" />
          ) : (
            <Thumb item={item} art={0.62} className="h-72 w-full md:m-3 md:h-[calc(100%-1.5rem)] md:w-[calc(100%-1.5rem)] md:rounded-2xl" />
          )}
          <CloseButton onClick={onClose} className="absolute right-5 top-5 z-10 shadow-sm md:hidden" />
          <button
            key={String(fav)}
            onClick={onFav}
            aria-pressed={fav}
            aria-label={fav ? t("unfav") : t("fav")}
            className={`absolute right-[4.75rem] top-5 z-10 md:right-5 grid h-11 w-11 place-items-center rounded-full bg-white shadow-sm ring-1 ring-black/10 transition-transform active:scale-90 ${fav ? "animate-bump" : ""}`}
            style={fav ? { color } : undefined}
          >
            <Icon name="heart" size={20} filled={fav} />
          </button>
          <button onClick={onShare} aria-label={t("share")} className="absolute right-[8.5rem] top-5 z-10 md:right-[4.75rem] grid h-11 w-11 place-items-center rounded-full bg-white shadow-sm ring-1 ring-black/10 active:scale-90">
            <Icon name="share" size={19} />
          </button>
          {item.model && item.image && (
            <div className="absolute left-5 top-5 z-10 flex rounded-full bg-white p-0.5 fs-13 font-semibold ring-1 ring-black/10">
              <button onClick={() => setView("3d")} className={`rounded-full px-3 py-1.5 transition-colors ${view === "3d" ? "bg-ink text-white" : ""}`}>3D</button>
              <button onClick={() => setView("foto")} className={`rounded-full px-3 py-1.5 transition-colors ${view === "foto" ? "bg-ink text-white" : ""}`}>{t("photo")}</button>
            </div>
          )}
        </div>
        <div
          className="space-y-5 p-5 md:overflow-y-auto md:pt-7"
          onTouchStart={(e) => { swipe.current = (e.target as Element).closest(".no-scrollbar, input, textarea") ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
          onTouchEnd={(e) => {
            const s0 = swipe.current;
            swipe.current = null;
            if (!s0) return;
            const dx = e.changedTouches[0].clientX - s0.x, dy = e.changedTouches[0].clientY - s0.y;
            if (Math.abs(dx) < 80 || Math.abs(dy) > 45) return;
            const go = dx < 0 ? near.next : near.prev;
            if (go) onGo(go, dx < 0 ? "next" : "prev");
          }}
        >
          <div>
            <div className="flex items-start justify-between gap-4 md:pr-14">
              <h3 className="fs-24 font-extrabold leading-tight">{half ? nomeMeio(name, tr(half, lang).name) : name}</h3>
              <div className="shrink-0 pt-1 text-right">
                <p className="tnum font-display fs-20 font-bold" style={{ color: "var(--accent-ink)" }}>{brl(half ? Math.floor((basePrice(item) + basePrice(half)) / 2) : basePrice(item))}</p>
                {!half && basePrice(item) < item.price_cents && <p className="tnum fs-13 text-black/60 line-through">{brl(item.price_cents)}</p>}
              </div>
            </div>
            {(promoActive(item.promo ?? null, item.price_cents) || item.popular) && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {promoActive(item.promo ?? null, item.price_cents) && <PromoPill item={item} t={t} />}
                {item.popular && <PopularPill t={t} />}
              </div>
            )}
            {!half && item.caption && <p className="mt-1 fs-15 font-semibold" style={{ color: `color-mix(in srgb, var(--accent-ink) 85%, var(--ink-mix, #172033))` }}>{item.caption}</p>}
            {!half && item.match && (
                  <p className="mt-2 flex items-center gap-1.5 fs-14 font-semibold text-emerald-900"><Icon name="check" size={16} stroke={2.6} /> {t("match", { p: item.match.pct, n: item.match.n })}</p>
                )}
                {half ? [item, half].map((x) => tr(x, lang).description && <p key={x.id} className="mt-2 fs-15 leading-relaxed text-black/70"><b>{tr(x, lang).name}:</b> {tr(x, lang).description}</p>) : description && <p className="mt-2 fs-15.5 leading-relaxed text-black/70">{description}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <Pill>{t("servesLong", { n: item.serves, p: item.serves === 1 ? t("person") : t("people") })}</Pill>
              {item.tags.map((tag) => <TagPill key={tag} tag={tag} />)}
            </div>
            <div className="mt-3.5 flex gap-1.5 empty:hidden">
              {!half && sizes.map((o) => (
                <button key={o.id} type="button" onClick={() => onCompare(o)} aria-label={`${t("cmpWith")} ${tr(o, lang).name}`} className={ACAO}>
                  <Icon name="ruler" size={19} stroke={1.9} /> {t("cmp")}
                </button>
              )).slice(0, 1)}
              {item.model && !half && view === "3d" && !totem && (
                <button type="button" disabled={shooting} onClick={async () => { const el = stage.current?.querySelector<HTMLElement>("model-viewer"); if (!el) return; setShooting(true); await onPhoto(el); setShooting(false); }} className={ACAO}>
                  <Icon name="image" size={19} stroke={1.9} /> {t("sendPhoto")}
                </button>
              )}
              {onInvite && !half && (
                <button type="button" onClick={onInvite} className={ACAO}><Icon name="users" size={19} stroke={1.9} /> {t("inviteBtn")}</button>
              )}
              <Ouvir className={ACAO} lang={lang} t={t} text={[name, item.caption, description, brl(basePrice(item)), allergens.length ? t("contains", { list: allergens.map((a) => allergenLabel(a, lang)).join(", ") }) : ""].filter(Boolean).join(". ")} />
            </div>
          </div>

          {item.available && !paused && halves.length > 0 && (
            <div className="rounded-2xl p-3.5 ring-1 ring-black/10">
              <div className="flex rounded-xl bg-[#efefeb] p-1 fs-14.5 font-semibold" role="radiogroup" aria-label={t("half")}>
                {([false, true] as const).map((v) => <button key={String(v)} type="button" role="radio" aria-checked={halfOn === v} onClick={() => { setHalfOn(v); setHalfErr(""); }} className={`min-h-11 flex-1 rounded-lg transition-colors ${halfOn === v ? "bg-white shadow-sm" : "text-black/60"}`}>{v ? t("half") : t("whole")}</button>)}
              </div>
              {halfOn && (
                <>
                  <p className="mt-3 fs-14 text-black/65">{t("halfSub")}</p>
                  <div className="no-scrollbar -mx-3.5 mt-2.5 flex gap-2.5 overflow-x-auto px-3.5 pb-1" role="radiogroup" aria-label={t("halfSub")}>
                    {halves.map((h) => (
                      <button key={h.id} type="button" role="radio" aria-checked={h.id === halfId} onClick={() => { setHalfId(h.id); setHalfErr(""); if (item.model && h.model) { setView("3d"); setTimeout(() => stage.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); } }} className="w-[104px] shrink-0 overflow-hidden rounded-2xl bg-white text-left ring-1 ring-black/10" style={h.id === halfId ? { boxShadow: `0 0 0 2.5px ${color}` } : undefined}>
                        <Thumb item={h} className="aspect-square w-full" />
                        <span className="block px-2 py-1.5"><span className="line-clamp-2 fs-12.5 font-semibold leading-tight">{tr(h, lang).name}</span><span className="tnum block fs-12.5 text-black/60">{brl(basePrice(h))}</span></span>
                      </button>
                    ))}
                  </div>
                  {halfErr && <p role="alert" className="mt-2 fs-14 font-semibold text-red-700">{halfErr}</p>}
                </>
              )}
            </div>
          )}

          <div className="rounded-2xl bg-[#efefeb] p-3.5 fs-14">
            <p className="flex items-center gap-1.5 font-semibold"><Icon name="info" size={16} /> {t("allergens")}</p>
            <p className="mt-1 text-black/70">
              {!knows
                ? t("allergenUnknown")
                : allergens.length
                  ? `${t("contains", { list: allergens.map((a) => allergenLabel(a, lang)).join(", ") })} ${t("allergenNote")}`
                  : `${t("noMain")} ${t("allergenNote")}`}
            </p>
          </div>

          {!item.available && sub?.available && (
            <button onClick={() => onOpen(sub)} className="flex w-full items-center gap-3 rounded-2xl p-3 text-left ring-1 ring-black/10">
              <Thumb item={sub} className="h-12 w-12 shrink-0 rounded-xl" />
              <span className="flex-1 font-semibold">{t("tryInstead", { name: tr(sub, lang).name })}</span>
              <Icon name="right" size={16} />
            </button>
          )}

          {item.available && !paused && groups.map((g) => {
            const chosen = picks[g.id] ?? [];
            const bad = tried && chosen.length < g.min;
            return (
              <fieldset key={g.id} id={`grp-${g.id}`} className={`rounded-2xl p-3.5 ring-1 transition-colors ${bad ? "bg-red-50 ring-red-300" : "ring-black/10"}`}>
                <legend className="sr-only">{g.name}</legend>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="fs-16 font-bold">{g.name}</p>
                  <span className={`rounded-full px-2.5 py-1 fs-12 font-bold ${g.min > 0 ? (chosen.length >= g.min ? "bg-emerald-100 text-emerald-800" : "bg-ink text-white") : "bg-black/[0.06] text-black/60"}`}>
                    {g.min > 0 ? (chosen.length >= g.min ? "✓" : t("required")) : t("optional")}
                  </span>
                </div>
                <p className="-mt-1 mb-2 fs-13 text-black/55">{g.max === 1 ? t("chooseOne") : g.min > 1 ? t("chooseAtLeast", { n: g.min }) : t("chooseUpTo", { n: g.max })}</p>
                <div className="space-y-1.5">
                  {g.choices.map((c) => {
                    const on = chosen.includes(c.id);
                    const full = !on && g.max > 1 && chosen.length >= g.max;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        role={g.max === 1 ? "radio" : "checkbox"}
                        aria-checked={on}
                        disabled={full}
                        onClick={() => toggle(g.id, c.id, g.max)}
                        className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left fs-15 transition-colors disabled:opacity-40 ${on ? "bg-white" : "bg-white ring-1 ring-black/10 hover:ring-black/20"}`}
                        style={on ? { boxShadow: `inset 0 0 0 2px ${color}` } : undefined}
                      >
                        <span className={`grid h-[22px] w-[22px] shrink-0 place-items-center border-2 ${g.max === 1 ? "rounded-full" : "rounded-md"} ${on ? "" : "border-black/30 bg-white"}`} style={on ? { background: color, borderColor: color } : undefined}>
                          {on && <Icon name="check" size={13} stroke={3} className="text-white" />}
                        </span>
                        <span className="flex-1 font-medium">{c.name}</span>
                        {c.price_cents > 0 && <span className="tnum fs-14 text-black/60">+ {brl(c.price_cents)}</span>}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}

          {item.available && !paused && (
            <div>
              <label className="label" htmlFor="obs">{t("notesQ")}</label>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {quick.map((k) => {
                  const s = t(k), on = parts.some((x) => x.toLowerCase() === s.toLowerCase());
                  return <button key={k} type="button" aria-pressed={on} onClick={() => tapNote(s)} className={`min-h-9 rounded-full px-3 fs-13.5 font-semibold transition-colors ${on ? "bg-ink text-white" : "bg-black/[0.06] text-black/75"}`}>{s}</button>;
                })}
              </div>
              <input id="obs" className="input" value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} placeholder={t("notesPh")} />
            </div>
          )}

          {item.available && !paused && pairsList.length > 0 && (
            <div>
              <p className="mb-2 fs-15 font-bold">{t("goesWith")}</p>
              <div className="space-y-2">
                {pairsList.map((g) =>
                  added.includes(g.id) ? (
                    <p key={g.id} className="animate-fade flex items-center gap-2 rounded-2xl bg-white p-3 fs-14 font-semibold ring-1 ring-black/[0.06]">
                      <Icon name="check" size={16} stroke={2.4} className="text-leaf" /> {t("added", { name: tr(g, lang).name })}
                    </p>
                  ) : (
                    <SuggestRow key={g.id} item={g} name={tr(g, lang).name} color={color} t={t} onOpen={() => onOpen(g)} onAdd={() => { onAddPair(g.id); setAdded((a) => [...a, g.id]); }} />
                  )
                )}
              </div>
            </div>
          )}

          {(near.prev || near.next) && (
            <nav aria-label={t("otherDishes")} className="grid grid-cols-2 gap-2.5 border-t border-line pt-5">
              {(["prev", "next"] as const).map((d) => { const x = near[d]; return x ? (
                <button key={d} type="button" onClick={() => onGo(x, d)} aria-label={`${t(d === "prev" ? "prevDish" : "nextDish")}: ${tr(x, lang).name}`} className={`flex min-w-0 items-center gap-2.5 rounded-2xl p-2 ring-1 ring-black/[0.08] transition active:scale-[0.98] ${d === "next" ? "col-start-2 flex-row-reverse text-right" : "text-left"}`}>
                  <Thumb item={x} className="h-12 w-12 shrink-0 rounded-xl" />
                  <span className="min-w-0 flex-1"><span className="block fs-12.5 text-black/60">{t(d === "prev" ? "prevDish" : "nextDish")}</span><span className="line-clamp-2 fs-13.5 font-semibold leading-tight">{tr(x, lang).name}</span></span>
                </button>
              ) : null; })}
            </nav>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3 border-t border-line bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:[&>button]:max-w-[420px] md:[&>div]:ml-auto">
        {paused ? (
          <p className="flex-1 py-2 text-center fs-14 text-black/60">{t("pausedShort")}</p>
        ) : item.available ? (
          <>
            <Stepper qty={qty} min={1} onChange={(q) => setQty(Math.min(50, q))} size="lg" />
            <button onClick={add} className="btn h-12 flex-1 justify-between px-5 fs-15.5 text-white" style={{ background: color }}>
              <span className="truncate">{missing && tried ? t("missingChoice", { g: missing.name.toLowerCase() }) : initial ? t("saveChange") : t("add")}</span>
              <span className="tnum">{brl(unit * qty)}</span>
            </button>
          </>
        ) : (
          <p className="flex-1 py-2 text-center font-semibold text-black/60">{item.off_day ? t("onlyDaysLong", { d: nomesDosDias(item.week_days ?? [], lang) }) : t("soldOutToday")}</p>
        )}
      </div>
    </Sheet>
  );
}

function CallSheet({ slug, t, table, setTable, onClose, onDone }: { slug: string; t: T; table: string; setTable: (t: string) => void; onClose: () => void; onDone: (msg: string) => void }) {
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  async function call(type: "atendente" | "conta") {
    if (!table.trim()) return setErr(t("typeTable"));
    setBusy(type);
    setErr("");
    try {
      await api(`/api/r/${slug}/calls`, { body: { type, table: table.trim() } });
      onDone(type === "conta" ? t("billAsked", { t: table.trim() }) : t("serverComing", { t: table.trim() }));
    } catch (e: any) {
      setErr(e.message);
      setBusy("");
    }
  }
  return (
    <Sheet onClose={onClose} label={t("callServer")}>
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <h3 className="fs-22 font-extrabold">{t("needSomething")}</h3>
          <CloseButton onClick={onClose} />
        </div>
        <div className="mt-4">
          <label className="label" htmlFor="mesa-call">{t("yourTable")}</label>
          <input id="mesa-call" className="input h-12 max-w-32 text-lg font-bold" inputMode="numeric" value={table} maxLength={20} onChange={(e) => setTable(e.target.value)} />
        </div>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <button onClick={() => call("atendente")} disabled={!!busy} className="flex items-center gap-3 rounded-2xl bg-[#efefeb] p-4 text-left transition-colors hover:bg-[#e6e6e1] disabled:opacity-50">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-white"><Icon name="bell" size={22} /></span>
            <span><b className="block fs-15.5">{busy === "atendente" ? t("calling") : t("callServer")}</b><span className="fs-13.5 text-black/60">{t("callServerSub")}</span></span>
          </button>
          <button
            onClick={() => (table.trim() ? window.location.assign(`/r/${slug}/conta?mesa=${encodeURIComponent(table.trim())}`) : setErr(t("typeTable")))}
            disabled={!!busy}
            className="flex items-center gap-3 rounded-2xl bg-[#efefeb] p-4 text-left transition-colors hover:bg-[#e6e6e1] disabled:opacity-50"
          >
            <span className="grid h-11 w-11 place-items-center rounded-full bg-white"><Icon name="receipt" size={22} /></span>
            <span><b className="block fs-15.5">{busy === "conta" ? t("asking") : t("askBill")}</b><span className="fs-13.5 text-black/60">{t("askBillSub")}</span></span>
          </button>
        </div>
        {err && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 fs-14 text-red-800">{err}</p>}
      </div>
    </Sheet>
  );
}

function CartSheet(props: {
  slug: string;
  r: PublicRestaurant;
  t: T;
  lang: Lang;
  color: string;
  cart: CartLine[];
  setCart: React.Dispatch<React.SetStateAction<CartLine[]>>;
  onRemove: (idx: number) => void;
  byId: Map<string, MenuItem>;
  suggestions: MenuItem[];
  onAddSuggestion: (id: string) => void;
  onOpenItem: (x: MenuItem) => void;
  onEdit: (idx: number) => void;
  onSeeAll?: () => void;
  channel: "mesa" | "delivery";
  setChannel: (c: "mesa" | "delivery") => void;
  fromQr?: boolean;
  totem?: boolean;
  table: string;
  setTable: (t: string) => void;
  subtotal: number;
  onClose: () => void;
  onDone: (orderId: string, number: number) => void;
}) {
  const { slug, r, t, lang, color, cart, setCart, byId, channel, table, subtotal } = props;
  const [f, setF] = useState(() => store("gia:customer", { name: "", phone: "", address: "" }));
  // endereço separado (rua, número, bairro...): fica guardado neste celular para o próximo pedido
  const [addr, setAddr] = useState<Address>(() => ({ ...EMPTY_ADDRESS, ...store<Partial<Address>>("gia:addr", {}) }));
  const [cepState, setCepState] = useState<"" | "busy" | "notfound">("");
  const [editTable, setEditTable] = useState(false);
  const [pickup, setPickup] = useState<boolean>(() => Boolean((r.pickup_enabled && !r.delivery_enabled) || (r.pickup_enabled && store<string>(`gia:${slug}:modo`, "") === "retirada")));
  const zones = r.delivery_mode === "bairro" ? r.delivery_zones ?? [] : [];
  const [zone, setZone] = useState(() => zones.find((z) => zoneKey(z.name) === zoneKey(addr.district))?.name ?? "");
  const [notes, setNotes] = useState("");
  const methods = r.pay_methods?.length ? r.pay_methods : (["pix", "cartao", "dinheiro"] as const);
  const [payment, setPayment] = useState<"pix" | "cartao" | "dinheiro" | "">(() => (methods.length === 1 ? methods[0] : ""));
  const [changeFor, setChangeFor] = useState("");
  const [optin, setOptin] = useState(false);
  const [err, setErr] = useState<{ msg: string; reload?: boolean } | null>(null);
  const [busy, setBusy] = useState<"" | "sending" | "retrying">("");
  // valor novo confirmado pelo cliente quando o preço mudou no meio do caminho
  const [confirmed, setConfirmed] = useState<number | null>(null);
  const isRemote = channel === "delivery";
  const quote = isRemote ? deliveryQuote(r, { pickup, zone: zones.length ? zone : addr.district, subtotal }) : { ok: true as const, fee: 0, free: false };
  const fee = quote.ok ? quote.fee : 0;
  // cupom: guarda o que o servidor confirmou; o desconto acompanha a sacola
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponText, setCouponText] = useState("");
  const [couponErr, setCouponErr] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);
  const discount = isRemote && !(coupon?.kind === "frete" && pickup) ? couponDiscount(coupon, subtotal, fee) : 0;
  const usingCoupon = isRemote && !!coupon && subtotal >= coupon.min_order_cents && !(coupon.kind === "frete" && pickup);
  async function applyCoupon() {
    if (couponBusy) return;
    setCouponErr("");
    setCouponBusy(true);
    try {
      setCoupon(await api<Coupon>(`/api/r/${slug}/cupom`, { body: { code: couponText, subtotal, phone: f.phone, pickup } }));
      setCouponOpen(false);
      setErr(null);
    } catch (e: any) {
      setCouponErr(e.message);
    }
    setCouponBusy(false);
  }
  const total = subtotal + fee - discount;
  const missing = isRemote && !pickup && r.min_order_cents > subtotal ? r.min_order_cents - subtotal : 0;
  const toFree = isRemote && !pickup && (r.free_delivery_cents ?? 0) > 0 && subtotal < r.free_delivery_cents! ? r.free_delivery_cents! - subtotal : 0;
  const shownTotal = confirmed ?? total;
  useEffect(() => setConfirmed(null), [total]);

  function setMode(p: boolean) {
    setPickup(p);
    save(`gia:${slug}:modo`, p ? "retirada" : "entrega");
  }
  /** CEP → rua, bairro e cidade (consulta pública dos Correios via ViaCEP, direto do celular). */
  async function lookupCep(raw: string) {
    const cep = raw.replace(/\D/g, "").slice(0, 8);
    setAddr((a) => ({ ...a, cep }));
    if (cep.length !== 8) return setCepState("");
    setCepState("busy");
    try {
      const ctl = new AbortController();
      const tm = setTimeout(() => ctl.abort(), 6000);
      const j = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: ctl.signal }).then((x) => x.json());
      clearTimeout(tm);
      if (j?.erro) return setCepState("notfound");
      setAddr((a) => ({ ...a, cep, street: j.logradouro || a.street, district: j.bairro || a.district, city: [j.localidade, j.uf].filter(Boolean).join(" - ") || a.city }));
      const z = zones.find((x) => zoneKey(x.name) === zoneKey(j.bairro || ""));
      if (z) setZone(z.name);
      setCepState("");
      setTimeout(() => document.getElementById("end-num")?.focus(), 50);
    } catch {
      setCepState(""); // sem internet ou ViaCEP fora: a pessoa digita o endereço normalmente
    }
  }
  const visible = cart.map((l, idx) => ({ l, idx, it: byId.get(l.itemId) })).filter((x) => x.it?.available && (!x.l.half || byId.get(x.l.half)?.available));

  function setQty(idx: number, q: number) {
    if (q < 1) return props.onRemove(idx);
    setCart((c) => c.map((l, i) => (i === idx ? { ...l, qty: Math.min(50, q) } : l)).filter((l) => l.qty > 0));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setErr(null);
    if (props.totem && f.name.trim().length < 2) return setErr({ msg: t("needName") });
    if (isRemote) {
      if (!f.name.trim()) return setErr({ msg: t("needName") });
      if (f.phone.replace(/\D/g, "").length < 10) return setErr({ msg: t("needPhone") });
      if (!pickup) {
        const p = addressProblem(readAddress(addr));
        if (p) return setErr({ msg: p });
        if (zones.length && !zone) return setErr({ msg: t("chooseZone") });
      }
      if (!quote.ok) return setErr({ msg: quote.error });
      if (!payment) return setErr({ msg: t("choosePay") });
    }
    // item guardado antes de o prato ganhar uma escolha obrigatória (ex.: tamanho): abre para escolher
    const pend = visible.find((x) => !(x.l.half ? precoMeio(x.it!, byId.get(x.l.half)!, x.l.opts) : priceWith(x.it!, x.l.opts)).ok);
    if (pend) return props.onEdit(pend.idx);
    const body = {
      channel,
      pickup: isRemote && pickup,
      table,
      notes,
      name: f.name,
      phone: f.phone,
      ...(isRemote && !pickup ? { addr: readAddress(addr), zone: zones.length ? zone : "" } : {}),
      payment: isRemote ? payment : "",
      changeFor: isRemote && payment === "dinheiro" ? changeFor : "",
      items: visible.map((x) => x.l),
      sessionId: store<string>("gia:sid", ""),
      lang,
      marketingOptin: isRemote && optin,
      coupon: usingCoupon ? coupon!.code : "",
      expectedTotal: shownTotal,
    };
    // chave do envio: igual enquanto o pedido for o mesmo. Se a internet cair e a pessoa (ou o reenvio
    // automático) mandar de novo, o restaurante recebe UM pedido só.
    const sig = JSON.stringify([body.channel, body.pickup, body.table, body.items, body.addr, body.payment, body.changeFor, body.coupon, body.expectedTotal]);
    const pendKey = `gia:${slug}:envio`;
    const prev = store<{ key: string; sig: string } | null>(pendKey, null);
    const clientKey = prev && prev.sig === sig ? prev.key : crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    save(pendKey, { key: clientKey, sig });
    if (!props.totem && (isRemote || f.phone.trim())) save("gia:customer", f);
    if (isRemote && !pickup) save("gia:addr", readAddress(addr));
    setBusy("sending");
    for (let attempt = 0; ; attempt++) {
      try {
        const res = await api<{ id: string; number: number }>(`/api/r/${slug}/orders`, { body: { ...body, clientKey }, timeoutMs: 25000 });
        save(pendKey, null);
        props.onDone(res.id, res.number);
        return;
      } catch (e: any) {
        // sem internet / servidor ocupado: tenta de novo sozinho (com a MESMA chave, então não duplica)
        const transient = e.status === 0 || e.status >= 500;
        if (transient && attempt < 3) {
          setBusy("retrying");
          await new Promise((res) => setTimeout(res, [1200, 2500, 5000][attempt]));
          continue;
        }
        setBusy("");
        if (e.data?.code === "price_changed" && typeof e.data.total === "number") {
          setConfirmed(e.data.total);
          setErr({ msg: e.message, reload: true });
        } else if (e.data?.code === "coupon_invalid") {
          // o cupom acabou ou venceu nesse meio tempo: tira o desconto e mostra o valor certo antes de enviar de novo
          setCoupon(null);
          setErr({ msg: e.message });
        } else setErr({ msg: transient ? t("sendFailed") : e.message, reload: e.data?.code === "menu_changed" || e.data?.code === "sold_out" });
        return;
      }
    }
  }

  return (
    <Sheet onClose={props.onClose} label={t("yourOrder")}>
      <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 className="fs-22 font-extrabold">{t("yourOrder")}</h3>
          <CloseButton onClick={props.onClose} />
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {visible.length === 0 && <div className="py-6 text-center"><p className="text-black/60">{t("cartEmpty")}</p><button type="button" onClick={props.onClose} className="btn-ghost mt-4 h-11 px-5">{t("seeMenu")}</button></div>}
          <div className="divide-y divide-line">
            {visible.map(({ l, idx, it }) => (
              <div key={idx} className="flex items-center gap-3 py-3 first:pt-0">
                <Thumb item={it!} className="h-14 w-14 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-tight">{lineName(it!, byId.get(l.half ?? ""), lang)}</p>
                  {optSummary(it!, l.opts) && <p className="mt-0.5 fs-13 text-black/65">{optSummary(it!, l.opts)}</p>}
                  {l.notes && <p className="mt-0.5 fs-13 text-black/55">{l.notes}</p>}
                  <p className="mt-0.5 flex items-center gap-3 fs-14">
                    <span className="tnum text-black/65">{brl(unitOf(it!, l.opts, byId.get(l.half ?? "")) * l.qty)}</span>
                    <button type="button" onClick={() => props.onEdit(idx)} aria-label={t("editAria", { name: tr(it!, lang).name })} className="-my-2 inline-flex min-h-[36px] items-center gap-1 px-1 font-semibold underline decoration-black/25 underline-offset-2" style={{ color: "var(--accent-ink)" }}>
                      <Icon name="edit" size={14} /> {t("edit")}
                    </button>
                  </p>
                </div>
                <Stepper qty={l.qty} onChange={(q) => setQty(idx, q)} />
              </div>
            ))}
            {visible.length > 0 && <button type="button" onClick={props.onClose} className="flex min-h-12 w-full items-center gap-2 pt-1 fs-15 font-semibold" style={{ color: "var(--accent-ink)" }}><Icon name="plus" size={17} stroke={2.4} /> {t("addMore")}</button>}
          </div>

          {props.onSeeAll && (
            <button type="button" onClick={props.onSeeAll} className="flex w-full items-center gap-3 rounded-2xl p-3.5 text-left ring-1 ring-black/10 active:scale-[0.99]">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white" style={{ background: "#172033" }}><Icon name="cube" size={20} /></span>
              <span className="min-w-0 flex-1"><span className="block fs-15 font-bold">{t("seeAll")}</span><span className="block fs-13.5 text-black/60">{t("seeAllSub")}</span></span>
              <Icon name="right" size={18} className="text-black/40" />
            </button>
          )}

          {props.suggestions.length > 0 && (
            <div className="animate-fade rounded-3xl p-3.5" style={{ background: `${color}10` }}>
              <p className="mb-2.5 flex items-center gap-1.5 px-0.5 fs-15 font-bold"><Icon name="sparkle" size={16} /> {t("goesWithOrder")}</p>
              <div className="space-y-2">
                {props.suggestions.map((s) => (
                  <SuggestRow key={s.id} item={s} name={tr(s, lang).name} color={color} t={t} onOpen={() => props.onOpenItem(s)} onAdd={() => props.onAddSuggestion(s.id)} />
                ))}
              </div>
            </div>
          )}

          {!props.fromQr && r.dine_in_enabled && (r.delivery_enabled || r.pickup_enabled) && (
            <div className="flex rounded-xl bg-[#efefeb] p-1 fs-14 font-semibold">
              <button type="button" onClick={() => props.setChannel("mesa")} className={`flex-1 rounded-lg py-2.5 transition-colors ${channel === "mesa" ? "bg-white shadow-sm" : "text-black/55"}`}>{t("imAtTable")}</button>
              <button type="button" onClick={() => props.setChannel("delivery")} className={`flex-1 rounded-lg py-2.5 transition-colors ${channel === "delivery" ? "bg-white shadow-sm" : "text-black/55"}`}>{r.delivery_enabled && r.pickup_enabled ? t("remote") : r.delivery_enabled ? t("delivery") : t("pickupShort")}</button>
            </div>
          )}

          {channel === "mesa" ? (
            <div className="space-y-3">
              {props.totem ? (
                <div>
                  <label className="label" htmlFor="tt-nome">{t("totemName")}</label>
                  <input id="tt-nome" className="input h-14 text-xl font-bold" required maxLength={40} autoComplete="off" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
                </div>
              ) : props.fromQr && table && !editTable ? (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#efefeb] px-4 py-3">
                  <span className="flex items-center gap-2 fs-16 font-bold"><Icon name="table" size={19} /> {t("orderForTable", { n: table })}</span>
                  <button type="button" onClick={() => setEditTable(true)} className="fs-13.5 font-semibold underline underline-offset-2">{t("changeTable")}</button>
                </div>
              ) : (
                <div>
                  <label className="label" htmlFor="mesa">{t("tableNumber")}</label>
                  <input id="mesa" className="input h-12 max-w-32 text-lg font-bold" required inputMode="numeric" maxLength={20} value={table} onChange={(e) => props.setTable(e.target.value)} />
                </div>
              )}
              {r.loyalty?.on && (
                <div className="rounded-2xl p-3.5" style={{ background: `${color}10` }}>
                  <label className="label flex items-center gap-1.5" htmlFor="fone-fid"><Icon name="gift" size={16} /> {t("loyaltyPhone")}</label>
                  <input id="fone-fid" className="input" inputMode="tel" autoComplete="tel" maxLength={20} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="(11) 99999-9999" />
                  <p className="mt-1.5 fs-13 text-black/55">{t("loyaltyPhoneHint", { g: r.loyalty.goal, r: r.loyalty.reward })}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {r.delivery_enabled && r.pickup_enabled && (
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("howReceive")}>
                  {([false, true] as const).map((p) => (
                    <button key={String(p)} type="button" role="radio" aria-checked={pickup === p} onClick={() => setMode(p)} className={`flex items-center justify-center gap-2 rounded-xl px-2 py-3 fs-14.5 font-semibold ring-1 transition-colors ${pickup === p ? "bg-ink text-white ring-ink" : "bg-white ring-black/15"}`}>
                      <Icon name={p ? "bag" : "bike"} size={18} /> {p ? t("pickupShort") : t("delivery")}
                    </button>
                  ))}
                </div>
              )}
              {pickup ? (
                <div className="flex gap-3 rounded-2xl bg-[#efefeb] p-3.5 fs-14">
                  <Icon name="pin" size={18} className="mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold">{t("pickupAt")}</p>
                    <p className="text-black/70">{r.address || r.name}</p>
                    {r.pickup_eta && <p className="mt-0.5 text-black/60">{t("readyIn", { eta: r.pickup_eta })}</p>}
                  </div>
                </div>
              ) : (
                r.delivery_eta && <p className="flex items-center gap-1.5 fs-14 text-black/65"><Icon name="clock" size={16} /> {t("deliveryIn", { eta: r.delivery_eta })}</p>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="nome">{t("yourName")}</label>
                  <input id="nome" className="input" required autoComplete="name" maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="fone">{t("phone")}</label>
                  <input id="fone" className="input" required inputMode="tel" autoComplete="tel" maxLength={20} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="(11) 99999-9999" />
                </div>
              </div>
              {!pickup && (
                <fieldset className="space-y-3">
                  <legend className="label">{t("addressTitle")}</legend>
                  <div className="flex items-end gap-2">
                    <div className="w-36">
                      <label className="mb-1 block fs-13 text-black/60" htmlFor="end-cep">CEP</label>
                      <input id="end-cep" className="input tnum" inputMode="numeric" autoComplete="postal-code" maxLength={9} value={addr.cep.length > 5 ? `${addr.cep.slice(0, 5)}-${addr.cep.slice(5)}` : addr.cep} onChange={(e) => lookupCep(e.target.value)} placeholder="00000-000" />
                    </div>
                    <p className="pb-3 fs-13 text-black/55" aria-live="polite">{cepState === "busy" ? t("cepBusy") : cepState === "notfound" ? t("cepNotFound") : t("cepHint")}</p>
                  </div>
                  <div className="grid grid-cols-[1fr_6.5rem] gap-2">
                    <div>
                      <label className="mb-1 block fs-13 text-black/60" htmlFor="end-rua">{t("street")}</label>
                      <input id="end-rua" className="input" required autoComplete="address-line1" maxLength={120} value={addr.street} onChange={(e) => setAddr({ ...addr, street: e.target.value })} />
                    </div>
                    <div>
                      <label className="mb-1 block fs-13 text-black/60" htmlFor="end-num">{t("number")}</label>
                      <input id="end-num" className="input" required maxLength={12} value={addr.number} onChange={(e) => setAddr({ ...addr, number: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block fs-13 text-black/60" htmlFor="end-comp">{t("complement")}</label>
                    <input id="end-comp" className="input" autoComplete="address-line2" maxLength={60} value={addr.complement} onChange={(e) => setAddr({ ...addr, complement: e.target.value })} placeholder={t("complementPh")} />
                  </div>
                  {zones.length ? (
                    <div>
                      <label className="mb-1 block fs-13 text-black/60" htmlFor="end-bairro">{t("district")}</label>
                      <select id="end-bairro" className="input" required value={zone} onChange={(e) => { setZone(e.target.value); setAddr({ ...addr, district: e.target.value }); }}>
                        <option value="">{t("chooseZone")}</option>
                        {zones.map((z) => (
                          <option key={z.name} value={z.name}>{z.name} · {z.fee_cents ? brl(z.fee_cents) : t("free")}</option>
                        ))}
                      </select>
                      <p className="mt-1 fs-12.5 text-black/55">{t("zoneHint")}</p>
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block fs-13 text-black/60" htmlFor="end-bairro">{t("district")}</label>
                      <input id="end-bairro" className="input" required maxLength={60} value={addr.district} onChange={(e) => setAddr({ ...addr, district: e.target.value })} />
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block fs-13 text-black/60" htmlFor="end-ref">{t("reference")}</label>
                    <input id="end-ref" className="input" maxLength={120} value={addr.reference} onChange={(e) => setAddr({ ...addr, reference: e.target.value })} placeholder={t("referencePh")} />
                  </div>
                </fieldset>
              )}
              <fieldset>
                <legend className="label">{pickup ? t("payOnPickup") : t("payOnDelivery")}</legend>
                <div className={`grid gap-2 ${methods.length === 3 ? "grid-cols-3" : methods.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
                  {methods.map((p) => (
                    <button key={p} type="button" aria-pressed={payment === p} onClick={() => setPayment(p)} className={`rounded-xl px-2 py-3 fs-14 font-semibold ring-1 transition-colors ${payment === p ? "bg-ink text-white ring-ink" : "bg-white ring-black/15"}`}>
                      {p === "cartao" ? t("card") : p === "dinheiro" ? t("cash") : PAYMENT_LABEL[p]}
                    </button>
                  ))}
                </div>
                {payment === "dinheiro" && (
                  <div className="mt-3">
                    <label className="label" htmlFor="troco">{t("change")}</label>
                    <input id="troco" className="input max-w-40" inputMode="decimal" value={changeFor} onChange={(e) => setChangeFor(e.target.value)} placeholder="100" />
                  </div>
                )}
                {payment === "pix" && <p className="mt-2 fs-13.5 text-black/60">{t("pixNext")}</p>}
              </fieldset>
              <label className="flex items-start gap-2.5 fs-13.5 text-black/70">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#172033]" checked={optin} onChange={(e) => setOptin(e.target.checked)} />
                {t("optin")}
              </label>
            </div>
          )}
          <div>
            <label className="label" htmlFor="obs-pedido">{t("orderNotes")}</label>
            <input id="obs-pedido" className="input" maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={channel === "delivery" ? t("orderNotesDelivery") : t("orderNotesTable")} />
          </div>

          {isRemote && r.has_coupons && !coupon && (
            couponOpen ? (
              <div>
                <label className="label" htmlFor="cupom">{t("couponAsk")}</label>
                <div className="flex gap-2">
                  <input id="cupom" className="input uppercase" autoCapitalize="characters" autoComplete="off" maxLength={24} value={couponText} onChange={(e) => { setCouponText(e.target.value); setCouponErr(""); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCoupon(); } }} aria-describedby="cupom-msg" />
                  <button type="button" onClick={applyCoupon} disabled={couponBusy || !couponText.trim()} className="btn-dark h-[46px] shrink-0 px-4 disabled:opacity-40">{couponBusy ? "..." : t("apply")}</button>
                </div>
                <p id="cupom-msg" role="alert" className="mt-1.5 fs-13.5 text-red-800">{couponErr}</p>
              </div>
            ) : (
              <button type="button" onClick={() => setCouponOpen(true)} className="flex min-h-11 items-center gap-2 fs-14.5 font-semibold underline underline-offset-2">
                <Icon name="tag" size={17} /> {t("couponAsk")}
              </button>
            )
          )}
          {coupon && isRemote && !usingCoupon && (
            <p className="rounded-xl bg-amber-50 px-3 py-2.5 fs-14 text-amber-950">{coupon.kind === "frete" && pickup ? t("couponDeliveryOnly") : t("couponMin", { c: coupon.code, v: brl(coupon.min_order_cents) })}</p>
          )}
          <div className="space-y-1.5 rounded-2xl bg-[#efefeb] p-4 fs-14.5">
            <div className="flex justify-between"><span>{t("subtotal")}</span><span className="tnum">{brl(subtotal)}</span></div>
            {isRemote && !pickup && (
              <div className="flex justify-between">
                <span>{t("deliveryFee")}{zones.length && zone ? ` (${zone})` : ""}</span>
                <span className="tnum">{!quote.ok ? "–" : fee ? brl(fee) : t("free")}</span>
              </div>
            )}
            {isRemote && pickup && <div className="flex justify-between"><span>{t("pickupShort")}</span><span>{t("free")}</span></div>}
            {discount > 0 && (
              <div className="flex justify-between font-semibold text-emerald-800">
                <span>{t("coupon")} {coupon!.code} <button type="button" onClick={() => { setCoupon(null); setCouponText(""); }} className="ml-1 fs-13 underline underline-offset-2">{t("remove")}</button></span>
                <span className="tnum">-{brl(discount)}</span>
              </div>
            )}
            <div className="flex justify-between pt-1 font-display fs-18 font-bold"><span>{t("total")}</span><span className="tnum">{brl(shownTotal)}</span></div>
          </div>
          {toFree > 0 && !missing && <p className="rounded-xl bg-emerald-50 px-3 py-2.5 fs-14 text-emerald-950">{t("toFree", { v: brl(toFree) })}</p>}
          {missing > 0 && (
            <p className="rounded-xl bg-amber-50 px-3 py-2.5 fs-14 text-amber-950">
              {t("minMissing", { v: brl(missing), m: brl(r.min_order_cents) })}
            </p>
          )}
          {err && (
            <div role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 fs-14 text-red-800">
              {err.msg}
              {err.reload && (
                <button type="button" onClick={() => window.location.reload()} className="mt-2 block font-semibold underline underline-offset-2">{t("refreshMenu")}</button>
              )}
            </div>
          )}
        </div>
        <div className="border-t border-line bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button disabled={!!busy || !visible.length || missing > 0} aria-busy={!!busy} className="btn h-[52px] w-full justify-between px-5 fs-16 text-white disabled:bg-black/30" style={busy || !visible.length || missing > 0 ? undefined : { background: color }}>
            <span>{busy === "retrying" ? t("retrying") : busy ? t("sending") : confirmed != null ? t("sendNewTotal") : channel === "mesa" ? t("sendKitchen") : t("send")}</span>
            <span className="tnum">{brl(shownTotal)}</span>
          </button>
          {isRemote && r.whatsapp && visible.length > 0 && (
            <a
              className="mt-2 flex h-10 items-center justify-center gap-1.5 fs-14 font-semibold text-black/60 underline-offset-2 hover:underline"
              href={`https://wa.me/55${r.whatsapp.replace(/^55/, "")}?text=${encodeURIComponent(
                `${t("yourOrder")} (${r.name}):\n${visible.map(({ l, it }) => `${l.qty}x ${lineName(it!, byId.get(l.half ?? ""), "pt")}${optSummary(it!, l.opts) ? ` [${optSummary(it!, l.opts)}]` : ""}${l.notes ? ` (${l.notes})` : ""}`).join("\n")}\n${t("total")}: ${brl(total)}${pickup ? `\n${t("pickupShort")}` : addr.street ? `\n${formatAddress(readAddress(addr))}` : ""}`
              )}`}
              target="_blank"
              rel="noopener"
            >
              <Icon name="chat" size={16} /> {t("viaWhatsapp")}
            </a>
          )}
        </div>
      </form>
    </Sheet>
  );
}

const lineName = (it: MenuItem, half: MenuItem | undefined, lang: Lang) => (half ? nomeMeio(tr(it, lang).name, tr(half, lang).name) : tr(it, lang).name);
/** Preço de uma unidade com as escolhas (e a promoção, se estiver valendo). */
function unitOf(item: MenuItem, opts?: Picks, half?: MenuItem) {
  const p = half ? precoMeio(item, half, opts) : priceWith(item, opts);
  return p.ok ? p.unit : basePrice(item);
}
function optSummary(item: MenuItem, opts?: Picks) {
  if (!opts || !item.options?.length) return "";
  const p = priceWith(item, opts);
  return p.ok ? p.summary : "";
}

/** Preço na lista: promoção riscando o preço normal; "a partir de" quando as opções mudam o preço. */
function PriceTag({ item, color, t }: { item: MenuItem; color: string; t: T }) {
  const now = basePrice(item);
  const from = (item.options ?? []).some((g) => g.choices.some((c) => c.price_cents > 0));
  const minAdd = (item.options ?? []).filter((g) => g.min > 0).reduce((s, g) => s + Math.min(...g.choices.map((c) => c.price_cents)) * g.min, 0);
  return (
    <span className="mr-1 inline-flex items-baseline gap-1.5">
      {from && <span className="fs-12.5 text-black/60">{t("fromPrice")}</span>}
      <span className="tnum fs-15.5 font-bold" style={{ color: "var(--accent-ink)" }}>{brl(now + minAdd)}</span>
      {now < item.price_cents && <span className="tnum fs-13 text-black/60 line-through">{brl(item.price_cents + minAdd)}</span>}
    </span>
  );
}
function PopularPill({ t }: { t: T }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 fs-12 font-bold text-amber-900">
      <Icon name="sparkle" size={12} /> {t("popular")}
    </span>
  );
}
function PromoPill({ item, t }: { item: MenuItem; t: T }) {
  const to = item.promo?.to;
  return <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 fs-12 font-bold text-emerald-900">{to ? t("promoUntil", { h: to.replace(":00", "h").replace(":", "h") }) : t("promo")}</span>;
}

/** Título de seção com o símbolo da categoria (bebidas, combos, ofertas...). */
function SectionTitle({ icon, title, sub, color, className = "" }: { icon: string; title: string; sub?: string; color: string; className?: string }) {
  return (
    <div className={`titulo flex items-center gap-3 ${className}`}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl" style={{ background: `color-mix(in srgb, ${color} 12%, var(--surface, white))`, color: `color-mix(in srgb, ${color} 85%, var(--ink-mix, #172033))` }} aria-hidden>
        <Icon name={icon as IconName} size={21} stroke={1.8} />
      </span>
      <div className="min-w-0">
        <h2 className="fs-21 font-extrabold leading-tight">{title}</h2>
        {sub && <p className="fs-13 text-black/55">{sub}</p>}
      </div>
    </div>
  );
}
