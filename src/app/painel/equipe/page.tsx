"use client";
// Administração da Visatto: contas, pagamentos, interessados, 3D, contato da empresa e falhas do sistema.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, setTeamMode } from "@/lib/client";
import { brl } from "@/lib/format";
import { PLANS, type PlanId, type PlanState } from "@/lib/plans";
import Icon from "@/components/Icon";
import { usePainel } from "../ctx";
import { Confirm, Dialog, IconButton, Notice, PageHead, SwitchRow, Thumb } from "../ui";
import ModelStudio from "../cardapio/ModelStudio";

type Rest = { id: string; name: string; slug: string; whatsapp: string; items: number; models: number; requests: number; orders30: number; last_order: string | null; created_at: string; state: PlanState };
type Item = { id: string; name: string; image: string; category: string | null; model_status: string; model_published: boolean; model_requested_at: string | null };
type Pay = { id: string; restaurant_id?: string; restaurant_name?: string; plan: string; amount_cents: number; code: string; status?: string; informed_at?: string; created_at?: string; paid_at?: string };
type Lead = { id: string; name: string; restaurant: string; phone: string; city: string; topic: string; message: string; status: string; created_at: string };
type Emp = { whatsapp: string; email: string; pix_key: string; pix_name: string; pix_city: string; enforce: boolean };
type Data = { restaurants: Rest[]; payments: Pay[]; leads: Lead[]; errors: { path: string; message: string; n: number; last: string }[]; received: number; empresa: Emp };

const date = (d?: string | null) => (d ? new Date(d).toLocaleDateString("pt-BR") : "");
const planName = (p: string) => (p === "trial" ? "Teste" : PLANS[p as PlanId]?.name ?? "Cortesia");
const wa = (phone: string, text: string) => `https://wa.me/${phone.replace(/\D/g, "").replace(/^(?!55\d{10,11}$)/, "55")}?text=${encodeURIComponent(text)}`;
const TONE: Record<string, string> = { teste: "bg-sky-100 text-sky-950", ativo: "bg-emerald-100 text-emerald-900", vencendo: "bg-amber-100 text-amber-950", tolerancia: "bg-amber-100 text-amber-950", vencido: "bg-red-100 text-red-900", cortesia: "bg-black/[0.06] text-black/70" };
function PlanTag({ s }: { s: PlanState }) {
  const t = s.status === "cortesia" ? "Cortesia" : s.status === "vencido" || s.status === "tolerancia" ? `${planName(s.plan)} vencido` : `${planName(s.plan)}, ${s.days} ${s.days === 1 ? "dia" : "dias"}`;
  return <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[12.5px] font-bold ${TONE[s.status]}`}>{t}</span>;
}

export default function Administracao() {
  const { toast, reload } = usePainel();
  const [d, setD] = useState<Data | null>(null);
  const [off, setOff] = useState("");
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("contas");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<{ restaurant: Rest; items: Item[]; payments: Pay[] } | null>(null);

  const load = useCallback(() => api("/api/painel/equipe").then((x) => (x.off ? setOff(x.account) : setD(x))).catch((e) => setErr(e.message)), []);
  const open = useCallback((id: string) => api(`/api/painel/equipe?r=${id}`).then(setSel).catch((e) => setErr(e.message)), []);
  useEffect(() => {
    setTeamMode(true);
    load();
    return () => setTeamMode(false);
  }, [load]);
  /** toda ação: manda, avisa e atualiza os números */
  const act = useCallback(async (body: Record<string, unknown>, msg: string) => {
    setErr("");
    try {
      const x = await api("/api/painel/equipe", { body });
      if (msg) toast(msg);
      await load();
      reload();
      return x;
    } catch (e: any) {
      setErr(e.message);
      return null;
    }
  }, [load, reload, toast]);

  if (off)
    return (
      <div className="max-w-xl">
        <PageHead title="Administração" sub="Aqui você cuida das contas, dos pagamentos, dos interessados e do 3D. Ainda está desligada." />
        <div className="card mt-6 space-y-3 p-5 text-[15px]">
          <p>Para ligar, na Vercel, abra <b>Settings</b> e depois <b>Environment Variables</b>. Crie a variável <b>ADMIN_ACCOUNTS</b> com o código desta conta e publique de novo:</p>
          <input readOnly aria-label="Código desta conta" className="input font-mono" value={off} onFocus={(e) => e.target.select()} />
          <p className="text-[13.5px] text-black/60">Use uma conta só da empresa, com senha forte: ela cuida de todos os restaurantes.</p>
        </div>
      </div>
    );
  if (!d) return err ? <Notice tone="error">{err}</Notice> : <div className="skeleton h-64 rounded-2xl" aria-busy="true" />;
  if (sel) return <Conta sel={sel} err={err} act={act} refresh={() => open(sel.restaurant.id)} back={() => { setSel(null); setErr(""); load(); }} />;

  const newLeads = d.leads.filter((l) => l.status === "novo").length;
  const paying = d.restaurants.filter((r) => r.state.plan in PLANS && r.state.status !== "vencido");
  const tabs = [["contas", "Contas", 0], ["pagamentos", "Pagamentos", d.payments.length], ["interessados", "Interessados", newLeads], ["empresa", "Empresa", 0], ["falhas", "Falhas", d.errors.length]] as const;
  const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const shown = d.restaurants.filter((r) => norm(r.name).includes(norm(q)));

  return (
    <div>
      <PageHead title="Administração" sub={`${paying.length} ${paying.length === 1 ? "assinante" : "assinantes"}, ${d.restaurants.filter((r) => r.state.status === "teste").length} em teste. Recebido neste mês: ${brl(d.received)}.`}>
        <Link href="/painel/equipe/previa" className="btn-primary h-11"><Icon name="phone" size={17} /> Criar prévia</Link>
        <Link href="/painel/equipe/proposta" className="btn-dark h-11"><Icon name="receipt" size={17} /> Criar proposta</Link>
      </PageHead>
      {!d.empresa.pix_key && tab !== "empresa" && <div className="mt-5"><Notice tone="warn">Falta a chave Pix da empresa: sem ela, os restaurantes não conseguem pagar pelo painel. <button className="font-semibold underline" onClick={() => setTab("empresa")}>Preencher agora</button></Notice></div>}
      {err && <div className="mt-5" role="alert"><Notice tone="error">{err}</Notice></div>}
      <div className="no-scrollbar -mx-4 mt-6 flex gap-1.5 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Administração">
        {tabs.map(([k, l, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14.5px] font-semibold ${tab === k ? "bg-ink text-white" : "bg-white ring-1 ring-black/10"}`}>
            {l}{n > 0 && <span className={`tnum grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11.5px] font-bold ${tab === k ? "bg-white text-ink" : "bg-brand text-white"}`}>{n}</span>}
          </button>
        ))}
      </div>

      {tab === "contas" && (
        <>
          <input className="input mt-5 max-w-sm" type="search" aria-label="Buscar restaurante" placeholder="Buscar restaurante" value={q} onChange={(e) => setQ(e.target.value)} />
          <ul className="card mt-4 divide-y divide-line">
            {shown.length === 0 && <li className="p-6 text-center text-black/60">Nenhum restaurante com esse nome.</li>}
            {shown.map((r) => (
              <li key={r.id}>
                <button onClick={() => open(r.id)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3.5 text-left hover:bg-black/[0.02]">
                  <span className="min-w-0 flex-1 basis-44"><b className="block truncate text-[15.5px]">{r.name}</b><span className="text-[13px] text-black/60">{r.items} pratos, {r.models} com 3D, {r.orders30} pedidos em 30 dias</span></span>
                  {r.requests > 0 && <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[12.5px] font-bold text-amber-950">{r.requests} {r.requests === 1 ? "pedido" : "pedidos"} de 3D</span>}
                  <PlanTag s={r.state} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === "pagamentos" && (
        <ul className="card mt-5 divide-y divide-line">
          {d.payments.length === 0 && <li className="p-8 text-center text-[14.5px] text-black/60">Nenhum pagamento esperando conferência.</li>}
          {d.payments.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
              <span className="min-w-0 flex-1 basis-52"><b className="block text-[15.5px]">{p.restaurant_name}: {brl(p.amount_cents)}</b><span className="text-[13.5px] text-black/60">{planName(p.plan)}, avisou em {date(p.informed_at)}. Procure no extrato o código <b className="text-ink">{p.code}</b></span></span>
              <button onClick={() => act({ action: "confirmar", id: p.id }, "Pagamento confirmado, plano liberado")} className="btn-primary h-10 px-4 text-[14px]">Confirmar</button>
              <button onClick={() => act({ action: "nao-recebido", id: p.id }, "Marcado como não recebido")} className="btn-ghost h-10 px-4 text-[14px]">Não recebi</button>
            </li>
          ))}
        </ul>
      )}

      {tab === "interessados" && (
        <ul className="card mt-5 divide-y divide-line">
          {d.leads.length === 0 && <li className="p-8 text-center text-[14.5px] text-black/60">Quem pedir uma demonstração pelo site aparece aqui.</li>}
          {d.leads.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
              <span className="min-w-0 flex-1 basis-52">
                <b className="block text-[15.5px]">{l.name}{l.restaurant ? `, ${l.restaurant}` : ""}</b>
                <span className="block text-[13.5px] text-black/60">{l.topic === "3d" ? "Quer o cardápio 3D" : "Quer uma demonstração"}{l.city ? `, ${l.city}` : ""}, em {date(l.created_at)}</span>
                {l.message && <span className="mt-1 block text-[14px]">{l.message}</span>}
              </span>
              <a href={wa(l.phone, `Olá, ${l.name}! Aqui é da Visatto. Você pediu ${l.topic === "3d" ? "um orçamento do cardápio 3D" : "uma demonstração do cardápio digital"} no nosso site.`)} target="_blank" rel="noopener" onClick={() => l.status === "novo" && act({ action: "interessado", id: l.id, status: "falando" }, "")} className="btn-primary h-10 px-4 text-[14px]">Chamar no WhatsApp</a>
              <select aria-label={`Situação de ${l.name}`} className="input h-10 w-auto py-0 text-[14px]" value={l.status} onChange={(e) => act({ action: "interessado", id: l.id, status: e.target.value }, "Situação salva")}>
                <option value="novo">Novo</option><option value="falando">Em conversa</option><option value="fechou">Fechou</option><option value="perdido">Não quis</option>
              </select>
              <IconButton icon="trash" label={`Apagar ${l.name}`} danger onClick={() => act({ action: "interessado", id: l.id, status: "apagar" }, "Contato apagado")} />
            </li>
          ))}
        </ul>
      )}

      {tab === "empresa" && <Empresa e={d.empresa} act={act} />}

      {tab === "falhas" && (
        <ul className="card mt-5 divide-y divide-line">
          {d.errors.length === 0 && <li className="p-8 text-center text-[14.5px] text-black/60">Nenhuma falha nos últimos 7 dias.</li>}
          {d.errors.map((e, i) => (
            <li key={i} className="px-4 py-3 text-[14px]"><b className="break-all">{e.path}</b> <span className="text-black/60">{e.n} {e.n === 1 ? "vez" : "vezes"}, última em {new Date(e.last).toLocaleString("pt-BR")}</span><span className="mt-0.5 block break-words text-black/70">{e.message}</span></li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Empresa({ e, act }: { e: Emp; act: (b: Record<string, unknown>, m: string) => Promise<any> }) {
  const [f, setF] = useState({ ...e, pix_type: /^\+55/.test(e.pix_key) ? "celular" : "outra" });
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const save = async (v = f) => { setBusy(true); await act({ action: "empresa", ...v }, "Dados salvos"); setBusy(false); };
  const field = (id: keyof Emp, label: string, hint = "", mode: "text" | "tel" | "email" = "text") => (
    <div>
      <label className="label" htmlFor={`e-${id}`}>{label}</label>
      <input id={`e-${id}`} className="input" inputMode={mode} value={String(f[id])} onChange={(ev) => set({ [id]: ev.target.value })} />
      {hint && <p className="mt-1.5 text-[13px] text-black/60">{hint}</p>}
    </div>
  );
  return (
    <form className="mt-5 max-w-2xl space-y-5" onSubmit={(ev) => { ev.preventDefault(); save(); }}>
      <section className="card space-y-4 p-5">
        <h2 className="text-[18px] font-extrabold">Contato</h2>
        {field("whatsapp", "WhatsApp de vendas e suporte", "Fica público: aparece no site e no painel dos restaurantes.", "tel")}
        {field("email", "E-mail de contato", "Também aparece no site. Pode ficar vazio.", "email")}
      </section>
      <section className="card space-y-4 p-5">
        <h2 className="text-[18px] font-extrabold">Pix que recebe as assinaturas</h2>
        <div className="grid gap-4 sm:grid-cols-[170px_1fr]">
          <div>
            <label className="label" htmlFor="e-tipo">Tipo da chave</label>
            <select id="e-tipo" className="input" value={f.pix_type} onChange={(ev) => set({ pix_type: ev.target.value })}><option value="outra">CNPJ, CPF, e-mail ou aleatória</option><option value="celular">Celular</option></select>
          </div>
          {field("pix_key", "Chave Pix")}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">{field("pix_name", "Nome de quem recebe")}{field("pix_city", "Cidade")}</div>
        <p className="text-[13px] text-black/60">Quem paga vê a chave e o nome no app do banco. Prefira a chave da empresa a um CPF.</p>
      </section>
      <section className="card p-5">
        <SwitchRow on={f.enforce} onChange={(v) => (v ? setSure(true) : (set({ enforce: false }), save({ ...f, enforce: false })))} title="Pausar pedidos de quem não assinou" text="Três dias depois do vencimento, os pedidos pelo celular param. O cardápio continua no ar e nada é apagado. Desligado, ninguém é bloqueado." />
      </section>
      <button className="btn-primary h-12 px-6" disabled={busy}>{busy ? "Salvando..." : "Salvar"}</button>
      {sure && <Confirm title="Pausar quem está vencido?" text="Vale na hora para todas as contas vencidas há mais de 3 dias. Confira antes, na aba Contas, quem está vencido." confirm="Ligar" onCancel={() => setSure(false)} onConfirm={() => { setSure(false); set({ enforce: true }); save({ ...f, enforce: true }); }} />}
    </form>
  );
}

function Conta({ sel, err, act, refresh, back }: { sel: { restaurant: Rest; items: Item[]; payments: Pay[] }; err: string; act: (b: Record<string, unknown>, m: string) => Promise<any>; refresh: () => void; back: () => void }) {
  const r = sel.restaurant;
  const { toast } = usePainel();
  const [item, setItem] = useState<Item | null>(null);
  const [plan, setPlan] = useState(r.state.plan in PLANS ? r.state.plan : r.state.plan === "trial" ? "trial" : "cortesia");
  const [days, setDays] = useState("30");
  const [link, setLink] = useState("");
  const [ask, setAsk] = useState(false);
  return (
    <div>
      <button onClick={back} className="mb-3 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-slate"><Icon name="left" size={15} /> Contas</button>
      <PageHead title={r.name} sub={`Conta criada em ${date(r.created_at)}.`}>
        {r.whatsapp && <a href={wa(r.whatsapp, `Olá! Aqui é da Visatto, sobre o cardápio do ${r.name}.`)} target="_blank" rel="noopener" className="btn-ghost"><Icon name="chat" size={16} /> WhatsApp</a>}
        <Link href={`/r/${r.slug}`} target="_blank" className="btn-ghost">Ver cardápio <Icon name="external" size={15} /></Link>
      </PageHead>
      {err && <div className="mt-5" role="alert"><Notice tone="error">{err}</Notice></div>}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="flex flex-wrap items-center gap-2 text-[17px] font-bold">Assinatura <PlanTag s={r.state} /></h2>
          {r.state.until && <p className="mt-1 text-[14px] text-black/60">{r.state.days! > 0 ? "Vale até" : "Venceu em"} {date(r.state.until)}.</p>}
          <form className="mt-4 flex flex-wrap items-end gap-2.5" onSubmit={async (e) => { e.preventDefault(); if (await act({ action: "plano", id: r.id, plan, days: Number(days) }, "Conta atualizada")) refresh(); }}>
            <div className="min-w-0 flex-1 basis-36"><label className="label" htmlFor="a-plano">Mudar para</label><select id="a-plano" className="input" value={plan} onChange={(e) => setPlan(e.target.value)}><option value="trial">Teste grátis</option><option value="essencial">Essencial</option><option value="profissional">Profissional</option><option value="cortesia">Cortesia (sem vencer)</option></select></div>
            {plan !== "cortesia" && <div className="w-28"><label className="label" htmlFor="a-dias">Dias a partir de hoje</label><input id="a-dias" className="input" inputMode="numeric" maxLength={3} value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, ""))} /></div>}
            <button className="btn-dark h-[46px] px-4">Salvar</button>
          </form>
          {sel.payments.length > 0 && <ul className="mt-4 space-y-1.5 border-t border-line pt-3 text-[13.5px]">{sel.payments.map((p) => <li key={p.id} className="flex justify-between gap-3"><span>{date(p.paid_at || p.created_at)}, {planName(p.plan)}, {p.code}</span><span className="tnum">{brl(p.amount_cents)} {p.status === "pago" ? "pago" : p.status === "informado" ? "em conferência" : "não recebido"}</span></li>)}</ul>}
        </section>
        <section className="card p-5">
          <h2 className="text-[17px] font-bold">Dono esqueceu a senha</h2>
          <p className="mt-1 text-[14px] text-black/60">Crie um link para ele escolher uma senha nova. Antes, confirme que é mesmo o dono: mande só para o WhatsApp cadastrado na conta.</p>
          {link ? (
            <div className="mt-4 flex gap-2"><input readOnly aria-label="Link de senha nova" className="input min-w-0 flex-1 text-[13px]" value={link} onFocus={(e) => e.target.select()} /><button className="btn-dark h-[46px] shrink-0 px-4" onClick={() => navigator.clipboard.writeText(link).then(() => toast("Link copiado"))}>Copiar</button></div>
          ) : (
            <button onClick={() => setAsk(true)} className="btn-ghost mt-4 h-11">Criar link de senha nova</button>
          )}
        </section>
      </div>
      <h2 className="mt-8 text-[17px] font-bold">Pratos em 3D</h2>
      <p className="text-[14px] text-black/60">Toque em um prato para enviar o arquivo 3D, conferir o tamanho e publicar.</p>
      <ul className="card mt-3 divide-y divide-line">
        {sel.items.length === 0 && <li className="p-6 text-center text-black/60">Este restaurante ainda não tem pratos.</li>}
        {sel.items.map((i) => (
          <li key={i.id}>
            <button onClick={() => setItem(i)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-black/[0.02]">
              <Thumb src={i.image} name={i.name} className="h-12 w-12 shrink-0 rounded-xl" />
              <span className="min-w-0 flex-1"><b className="block truncate text-[15px]">{i.name}</b><span className="text-[13px] text-black/60">{i.category || "Sem categoria"}</span></span>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12.5px] font-bold ${i.model_published ? "bg-emerald-100 text-emerald-900" : i.model_requested_at ? "bg-amber-100 text-amber-950" : "bg-black/[0.05] text-black/65"}`}>
                {i.model_published ? "Publicado" : i.model_status === "revisar" ? "Conferir" : i.model_requested_at ? "Pediu 3D" : "Sem 3D"}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {ask && <Confirm title="Criar link de senha nova?" text="Quem abrir o link entra na conta e troca a senha. Vale por 24 horas e funciona uma vez. Links antigos deixam de valer." confirm="Criar link" onCancel={() => setAsk(false)} onConfirm={async () => { setAsk(false); const x = await act({ action: "senha", id: r.id }, ""); if (x?.link) setLink(x.link); }} />}
      {item && (
        <Dialog label={`3D de ${item.name}`} onClose={() => setItem(null)} wide>
          <div className="flex items-center justify-between gap-3 border-b border-line p-5">
            <h2 className="min-w-0 truncate text-[19px] font-extrabold">{item.name}</h2>
            <button onClick={() => setItem(null)} aria-label="Fechar" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/[0.05]"><Icon name="close" size={18} /></button>
          </div>
          <div className="overflow-y-auto p-5"><ModelStudio team slug={r.slug} itemId={item.id} itemName={item.name} image={item.image || undefined} onChanged={refresh} /></div>
        </Dialog>
      )}
    </div>
  );
}
