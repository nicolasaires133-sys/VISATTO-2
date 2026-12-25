"use client";
// Estrutura do painel do restaurante. No computador: menu lateral. No celular: barra inferior, como um app.
// Os pedidos e os chamados das mesas são consultados aqui, então o aviso sonoro toca em qualquer tela do painel.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PainelCtx, type Call, type Order } from "./ctx";
import { api } from "@/lib/client";
import Logo from "@/components/Logo";
import Icon from "@/components/Icon";
import InstallApp from "./InstallApp";
import { ModoBotao, TemaBolinhas } from "./Tema";
import { limparTema, useTemaPainel } from "@/lib/temaPainel";
import { Tour } from "./ajuda-ui";
import { Confirm, Dialog } from "./ui";
import { ROLES, SCREENS } from "./funcoes";
import type { PainelState } from "./ctx";

const NAV = [
  { href: "/painel", label: "Pedidos", short: "Pedidos", icon: "receipt", group: "Dia a dia" },
  { href: "/painel/reservas", label: "Reservas e fila", short: "Reservas", icon: "clock", group: "Dia a dia", mobileHidden: true },
  { href: "/painel/estoque", label: "Pratos de hoje", short: "Pratos", icon: "bowl", group: "Dia a dia", mobileHidden: true },
  { href: "/painel/cardapio", label: "Cardápio", short: "Cardápio", icon: "list", group: "Seu cardápio" },
  { href: "/painel/aparencia", label: "Aparência", short: "Aparência", icon: "palette", group: "Seu cardápio", mobileHidden: true },
  { href: "/painel/qrcodes", label: "QR codes e links", short: "QR codes", icon: "qr", group: "Seu cardápio" },
  { href: "/painel/imprimir", label: "Cardápio em papel", short: "Papel", icon: "printer", group: "Seu cardápio", mobileHidden: true },
  { href: "/painel/importar", label: "Importar cardápio", short: "Importar", icon: "upload", group: "Seu cardápio", mobileHidden: true },
  { href: "/painel/insights", label: "Resultados", short: "Resultados", icon: "chart", group: "Vender mais" },
  { href: "/painel/cupons", label: "Cupons", short: "Cupons", icon: "tag", group: "Vender mais", mobileHidden: true },
  { href: "/painel/divulgar", label: "Divulgar", short: "Divulgar", icon: "image", group: "Vender mais", mobileHidden: true },
  { href: "/painel/pessoas", label: "Equipe", short: "Equipe", icon: "user", group: "Conta", mobileHidden: true },
  { href: "/painel/assinatura", label: "Assinatura", short: "Assinatura", icon: "wallet", group: "Conta", mobileHidden: true },
  { href: "/painel/config", label: "Configurações", short: "Ajustes", icon: "settings", group: "Conta", mobileHidden: true },
  { href: "/painel/ajuda", label: "Ajuda e tutoriais", short: "Ajuda", icon: "help", group: "Conta", mobileHidden: true },
  { href: "/painel/equipe", label: "Administração", short: "Administração", icon: "shield", group: "Conta", mobileHidden: true, team: true },
];

let audio: AudioContext | null = null;
function beep(kind: "pedido" | "chamado" = "pedido") {
  try {
    audio = audio || new (window.AudioContext || (window as any).webkitAudioContext)();
    const ctx = audio;
    if (ctx.state === "suspended") ctx.resume();
    const notes = kind === "pedido" ? [[880, 0], [1175, 0.18], [880, 0.5], [1175, 0.68]] : [[660, 0], [660, 0.22]];
    for (const [f, t] of notes) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f;
      o.connect(g);
      g.connect(ctx.destination);
      g.gain.setValueAtTime(0.28, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.16);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.17);
    }
  } catch {}
}

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [state, setState] = useState<(Pick<PainelState, "restaurant" | "aiEnabled" | "waiter" | "team" | "counts" | "role" | "member" | "plan" | "locked" | "support"> & { pending?: number }) | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [calls, setCalls] = useState<Call[]>([]);
  const [bookings, setBookings] = useState(0);
  const bookingsRef = useRef(0);
  const [offline, setOffline] = useState(false);
  const [sound, setSoundState] = useState(false);
  const soundRef = useRef(false);
  const known = useRef<{ orders: Set<string>; calls: Set<string> } | null>(null);

  // o tema escolhido vale no painel inteiro e sai quando a pessoa sai dele
  useTemaPainel(state?.restaurant);
  useEffect(() => limparTema, []);
  const [loadErr, setLoadErr] = useState("");
  const [more, setMore] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(""), 2600);
  }, []);
  const reload = useCallback(async () => {
    try {
      setState(await api("/api/painel/restaurant"));
      setLoadErr("");
    } catch (e: any) {
      if (e.status === 401) router.replace("/entrar");
      else setLoadErr(e.message || "Não foi possível abrir o painel.");
    }
  }, [router]);

  const refreshOrders = useCallback(async () => {
    try {
      const d = await api<{ orders: Order[]; calls: Call[]; bookings: number }>("/api/painel/orders");
      const calls = d.calls || [];
      if (known.current && soundRef.current) {
        if (d.orders.some((o) => o.status === "novo" && !known.current!.orders.has(o.id))) beep("pedido");
        else if (calls.some((c) => !known.current!.calls.has(c.id))) beep("chamado");
        else if ((d.bookings || 0) > bookingsRef.current) beep("chamado");
      }
      bookingsRef.current = d.bookings || 0;
      setBookings(d.bookings || 0);
      known.current = { orders: new Set(d.orders.map((o) => o.id)), calls: new Set(calls.map((c) => c.id)) };
      setOrders(d.orders);
      setCalls(calls);
      setOffline(false);
    } catch (e: any) {
      if (e.status === 401) router.replace("/entrar");
      else setOffline(true);
    }
  }, [router]);

  useEffect(() => {
    reload();
    try {
      const on = localStorage.getItem("visatto-som") === "1";
      setSoundState(on);
      soundRef.current = on;
    } catch {}
  }, [reload]);

  useEffect(() => {
    if (!state) return;
    refreshOrders();
    // com a aba escondida continua consultando (mais devagar), para o aviso sonoro funcionar
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(async () => {
        await refreshOrders();
        loop();
      }, document.hidden ? 15000 : 6000);
    };
    loop();
    const onVisible = () => !document.hidden && refreshOrders();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [!!state, refreshOrders]); // eslint-disable-line react-hooks/exhaustive-deps

  const pending = (orders?.filter((o) => o.status === "novo").length ?? 0) + calls.length;
  useEffect(() => {
    const page = NAV.find((n) => (n.href === "/painel" ? path === "/painel" : path.startsWith(n.href)))?.label ?? "Painel";
    document.title = `${pending ? `(${pending}) ` : ""}${page} · Visatto`;
  }, [pending, path]);

  function setSound(on: boolean) {
    setSoundState(on);
    soundRef.current = on;
    try {
      localStorage.setItem("visatto-som", on ? "1" : "0");
    } catch {}
    if (on) beep("pedido");
  }

  if (!state && loadErr)
    return (
      <div className="grid min-h-dvh place-items-center px-6">
        <div className="animate-enter max-w-sm text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-ink text-white"><Icon name="alert" size={26} /></span>
          <h1 className="mt-4 text-[24px] font-extrabold">O painel não abriu</h1>
          <p className="mt-2 text-[15px] text-black/60">{loadErr}</p>
          <button className="btn-primary mt-5 h-12 px-6" onClick={() => { setLoadErr(""); reload(); }}>Tentar de novo</button>
        </div>
      </div>
    );
  if (!state)
    return (
      <div className="grid min-h-dvh place-items-center" aria-busy="true">
        <div className="w-64 space-y-3">
          <div className="skeleton h-8 w-32 rounded-lg" />
          <div className="skeleton h-24 rounded-2xl" />
          <div className="skeleton h-24 rounded-2xl" />
        </div>
      </div>
    );
  const r = state.restaurant;
  const crewRole = state.role !== "dono" ? state.role : null;
  const nav = NAV.filter((n) => (crewRole ? SCREENS[crewRole].includes(n.href) : !n.team || state.team));
  const bottom = crewRole ? nav : nav.filter((n) => !n.mobileHidden);
  const hiddenNav = nav.filter((n) => !bottom.includes(n));
  const allowed = !crewRole || SCREENS[crewRole].includes(path);
  const plan = state.plan;
  const support = state.support?.whatsapp ? `https://wa.me/${state.support.whatsapp}?text=${encodeURIComponent(`Olá! Sou do ${r.name} e preciso de ajuda no painel.`)}` : "";
  const planMsg =
    !plan || path.startsWith("/painel/assinatura") ? ""
    : state.locked ? "Os pedidos pelo celular estão pausados porque a assinatura venceu."
    : plan.status === "teste" && plan.days! <= 3 ? `Seu teste grátis acaba ${plan.days === 1 ? "em 1 dia" : `em ${plan.days} dias`}.`
    : plan.status === "vencendo" ? `Seu plano vence ${plan.days === 1 ? "em 1 dia" : `em ${plan.days} dias`}.`
    : plan.status === "tolerancia" || plan.status === "vencido" ? (plan.plan === "trial" ? "Seu teste grátis acabou." : "Seu plano venceu.") : "";
  const isActive = (href: string) => (href === "/painel" ? path === "/painel" : path.startsWith(href));
  const logout = async (sure = false) => {
    if (crewRole && !sure) return setLeaving(true);
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/entrar");
  };

  return (
    <PainelCtx.Provider value={{ ...state, reload, orders, calls, bookings, offline, refreshOrders, setOrders, setCalls, sound, setSound, toast }}>
      <a href="#conteudo" className="no-print sr-only z-[90] rounded-xl bg-ink px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Pular para o conteúdo</a>
      <div className="min-h-dvh md:flex">
        {/* Computador: menu lateral claro, agrupado pelo que a pessoa faz */}
        <aside className="no-print sticky top-0 hidden h-dvh w-[264px] shrink-0 lado flex-col overflow-y-auto border-r border-line bg-white px-3.5 py-4 md:flex">
          <div className="rounded-xl px-2.5 py-1">
            <div className="mb-3 flex items-start justify-between gap-2">
              <Link href="/painel" aria-label={`${r.name}, início do painel`}>
                {r.logo_url ? <img src={r.logo_url} alt="" className="h-14 w-14 rounded-2xl bg-white object-cover shadow-sm ring-1 ring-black/10" /> : <span aria-hidden className="grid h-14 w-14 place-items-center rounded-2xl bg-brand text-[24px] font-extrabold text-white">{r.name.trim().charAt(0).toUpperCase()}</span>}
              </Link>
              <ModoBotao className="text-slate hover:bg-ink/[0.06]" />
            </div>
            <p className="line-clamp-2 text-[17px] font-extrabold leading-tight">{r.name}</p>
            {crewRole && <p className="text-[13px] text-slate">{state.member?.name}, {ROLES[crewRole].name.toLowerCase()}</p>}
            <a href={`/r/${r.slug}`} target="_blank" data-tour="ver-cardapio" className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-semibold text-slate transition-colors hover:text-brand">
              Ver meu cardápio <Icon name="external" size={13} />
            </a>
          </div>
          <nav className="mt-3" aria-label="Painel">
            {["Dia a dia", "Seu cardápio", "Vender mais", "Conta"].filter((g) => nav.some((n) => n.group === g)).map((g) => (
              <div key={g} className="mt-3 first:mt-0">
                <p className="px-2.5 pb-1.5 text-[12.5px] font-semibold text-slate">{g}</p>
                <div className="space-y-0.5">
                  {nav.filter((n) => n.group === g).map((n) => (
                    <Link
                      key={n.href}
                      href={n.href}
                      data-tour={`nav-${n.href}`}
                      aria-current={isActive(n.href) ? "page" : undefined}
                      className={`group nav-item relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-[14.5px] font-semibold transition-colors duration-150 ${isActive(n.href) ? "bg-ink/[0.06] text-ink" : "text-slate hover:bg-ink/[0.04] hover:text-ink"}`}
                    >
                      <span aria-hidden className={`absolute -left-3.5 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand transition-all duration-300 ${isActive(n.href) ? "opacity-100" : "scale-y-0 opacity-0"}`} />
                      <Icon name={n.icon} size={18} className={isActive(n.href) ? "text-brand" : "text-slate group-hover:text-ink"} />
                      <span className="flex-1">{n.label}</span>
                      {n.href === "/painel" && pending > 0 && (
                        <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11.5px] font-bold text-white">{pending}</span>
                      )}
                      {n.href === "/painel/reservas" && bookings > 0 && <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11.5px] font-bold text-white">{bookings}</span>}
                      {n.team && !!state.pending && <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1.5 text-[11.5px] font-bold text-white">{state.pending}</span>}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </nav>
          <div className="mt-auto space-y-2 pt-6">
            <InstallApp />
            {plan?.status === "teste" && (
              <Link href="/painel/assinatura" className="block rounded-xl bg-cream px-3 py-2.5 text-[13px] text-slate hover:text-ink">
                <b className="text-ink">Teste grátis:</b> {plan.days === 1 ? "1 dia restante" : `${plan.days} dias restantes`}
              </Link>
            )}
            {support && (
              <a href={support} target="_blank" rel="noopener" className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-[14px] font-semibold text-slate transition-colors hover:bg-ink/[0.04] hover:text-ink"><Icon name="chat" size={18} /> Falar com o suporte</a>
            )}
            <div className="px-2.5 pb-1 pt-2"><p className="mb-2 text-[12.5px] font-semibold text-slate">Tema</p><TemaBolinhas /></div>
            <button onClick={() => logout()} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-[14px] font-semibold text-slate transition-colors hover:bg-ink/[0.04] hover:text-ink">
              <Icon name="logout" size={18} />
              Sair
            </button>
            <p className="flex items-center gap-1.5 px-2.5 pt-2 text-[12px] text-slate">feito com <Logo size={16} /></p>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* Celular: topo com o nome do restaurante */}
          <header className="no-print sticky top-0 z-20 flex items-center gap-2.5 border-b border-line bg-white/90 px-4 py-2.5 backdrop-blur-lg md:hidden">
            {r.logo_url ? <img src={r.logo_url} alt="" className="h-9 w-9 shrink-0 rounded-xl bg-white object-cover ring-1 ring-black/10" /> : <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-[16px] font-extrabold text-white">{r.name.trim().charAt(0).toUpperCase()}</span>}
            <p className="min-w-0 flex-1 truncate text-[16px] font-bold">{r.name}</p>
            {!crewRole && <Link href="/painel/ajuda" aria-label="Ajuda e tutoriais" data-tour="nav-/painel/ajuda" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate ring-1 ring-black/10">
              <Icon name="help" size={18} />
            </Link>}
            <a href={`/r/${r.slug}`} target="_blank" data-tour="ver-cardapio" className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-semibold ring-1 ring-black/10">
              Cardápio <Icon name="external" size={13} />
            </a>
          </header>
          <div className="no-print px-4 md:hidden">
            <InstallApp dismissible />
          </div>
          <main id="conteudo" key={path} tabIndex={-1} className="animate-enter mx-auto max-w-6xl px-4 pb-28 pt-5 outline-none md:px-10 md:py-9">
            {planMsg && (
              <p className="no-print mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-amber-50 px-4 py-3 text-[14.5px] text-amber-950 ring-1 ring-amber-200">
                <span className="min-w-0 flex-1 basis-52">{planMsg}</span>
                <Link href="/painel/assinatura" className="btn-dark h-10 px-4 text-[14px]">Ver assinatura</Link>
              </p>
            )}
            {allowed ? children : (
              <div className="py-16 text-center">
                <p className="text-[17px] font-bold">Esta tela é só do responsável pelo restaurante.</p>
                <Link href="/painel" className="btn-dark mt-4 h-11 px-5">Voltar aos pedidos</Link>
              </div>
            )}
          </main>
        </div>

        {/* Celular: barra inferior */}
        <nav className="no-print fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden" aria-label="Painel">
          {bottom.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              data-tour={`nav-${n.href}`}
              aria-current={isActive(n.href) ? "page" : undefined}
              className={`relative flex flex-1 flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-semibold ${isActive(n.href) ? "text-ink" : "text-slate"}`}
            >
              <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors duration-200 ${isActive(n.href) ? "bg-ink text-white" : ""}`}>
                <Icon name={n.icon} size={19} />
              </span>
              {n.short}
              {n.href === "/painel/reservas" && bookings > 0 && <span className="tnum absolute right-[calc(50%-26px)] top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10.5px] font-bold text-white ring-2 ring-white">{bookings}</span>}
              {n.href === "/painel" && pending > 0 && (
                <span className="tnum absolute right-[calc(50%-26px)] top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10.5px] font-bold text-white ring-2 ring-white">{pending}</span>
              )}
            </Link>
          ))}
          <button onClick={() => (crewRole ? logout() : setMore(true))} data-tour="nav-/painel/config" className={`relative flex flex-1 flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-semibold ${hiddenNav.some((n) => isActive(n.href)) ? "text-ink" : "text-slate"}`}>
            <span className={`grid h-7 w-12 place-items-center rounded-full ${hiddenNav.some((n) => isActive(n.href)) ? "bg-ink text-white" : ""}`}><Icon name={crewRole ? "logout" : "menu"} size={19} /></span>
            {crewRole ? "Sair" : "Mais"}
            {(!!state.pending || (!crewRole && bookings > 0)) && <span aria-hidden className="absolute right-[calc(50%-18px)] top-2 h-2.5 w-2.5 rounded-full bg-brand ring-2 ring-white" />}
          </button>
        </nav>
      </div>
      {!crewRole && <Tour />}
      {more && (
        <Dialog label="Mais telas" onClose={() => setMore(false)}>
          <nav className="overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]" aria-label="Mais telas">
            <ul className="grid grid-cols-2 gap-2">
              {hiddenNav.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} onClick={() => setMore(false)} aria-current={isActive(n.href) ? "page" : undefined} className={`flex min-h-14 items-center gap-3 rounded-2xl px-3.5 text-[15px] font-semibold ${isActive(n.href) ? "bg-ink text-white" : "bg-cream"}`}>
                    <Icon name={n.icon} size={19} /> <span className="min-w-0 flex-1 leading-tight">{n.label}</span>
                    {n.href === "/painel/reservas" && bookings > 0 && <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11.5px] font-bold text-white">{bookings}</span>}
                    {n.team && !!state.pending && <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11.5px] font-bold text-white">{state.pending}</span>}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-start justify-between gap-3 rounded-2xl bg-cream p-3.5"><div><p className="mb-2.5 text-[14px] font-bold">Tema do painel</p><TemaBolinhas /></div><ModoBotao className="ring-1 ring-black/10" /></div>
            {support && <a href={support} target="_blank" rel="noopener" className="btn-ghost mt-3 h-12 w-full"><Icon name="chat" size={18} /> Falar com o suporte</a>}
            <button onClick={() => logout()} className="btn-ghost mt-2 h-12 w-full"><Icon name="logout" size={18} /> Sair</button>
          </nav>
        </Dialog>
      )}
      {leaving && <Confirm title="Sair deste aparelho?" text="Para entrar de novo, você vai precisar de um link novo do responsável pelo restaurante." confirm="Sair" onCancel={() => setLeaving(false)} onConfirm={() => logout(true)} />}
      {/* confirmação do que acabou de ser salvo (o leitor de tela também lê) */}
      <div aria-live="polite" role="status" className="no-print pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex justify-center px-4 md:bottom-8">
        {toastMsg && (
          <p key={toastMsg + Date.now()} className="animate-pop flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[14.5px] font-semibold text-white shadow-xl">
            <Icon name="check" size={17} stroke={2.4} className="text-emerald-300" /> {toastMsg}
          </p>
        )}
      </div>
    </PainelCtx.Provider>
  );
}
