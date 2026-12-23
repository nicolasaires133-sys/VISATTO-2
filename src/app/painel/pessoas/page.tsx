"use client";
// Equipe do restaurante: cada pessoa entra com um link próprio e vê só o que a função dela precisa.
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { api } from "@/lib/client";
import Icon from "@/components/Icon";
import { usePainel } from "../ctx";
import { Confirm, Dialog, IconButton, Notice, PageHead } from "../ui";
import { ROLES, type RoleId } from "../funcoes";

type P = { id: string; name: string; role: RoleId; active: boolean; last_seen_at: string | null; waiting: boolean };

export default function Pessoas() {
  const { restaurant: r, toast } = usePainel();
  const [list, setList] = useState<P[] | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<RoleId>("garcom");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<{ name: string; url: string; qr: string } | null>(null);
  const [del, setDel] = useState<P | null>(null);
  const load = useCallback(() => api("/api/painel/pessoas").then((d) => setList(d.people)).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  async function show(who: string, url: string) {
    setLink({ name: who, url, qr: await QRCode.toDataURL(url, { margin: 1, width: 440 }) });
  }
  async function run(fn: () => Promise<void>) {
    setErr("");
    setBusy(true);
    try { await fn(); await load(); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  }

  return (
    <div className="max-w-4xl">
      <PageHead title="Equipe" sub="Cada pessoa entra com o próprio link. Ninguém precisa da sua senha." />
      {err && <div className="mt-5" role="alert"><Notice tone="error">{err}</Notice></div>}
      <form className="card mt-6 p-5" onSubmit={(e) => { e.preventDefault(); run(async () => { const d = await api("/api/painel/pessoas", { body: { name, role } }); setName(""); await show(name, d.link); }); }}>
        <label className="label" htmlFor="p-nome">Nome da pessoa ou do aparelho</label>
        <input id="p-nome" className="input max-w-md" maxLength={40} placeholder="Ex.: Ana, ou Tablet da cozinha" value={name} onChange={(e) => setName(e.target.value)} />
        <fieldset className="mt-4">
          <legend className="label">O que ela vai fazer</legend>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {(Object.keys(ROLES) as RoleId[]).map((k) => (
              <label key={k} className={`flex cursor-pointer gap-3 rounded-2xl p-3.5 ring-1 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${role === k ? "bg-cream ring-2 ring-ink" : "ring-black/10"}`}>
                <input type="radio" name="funcao" className="sr-only" checked={role === k} onChange={() => setRole(k)} />
                <Icon name={ROLES[k].icon} size={20} className="mt-0.5 shrink-0" />
                <span><b className="block text-[15px]">{ROLES[k].name}</b><span className="text-[13.5px] text-black/60">{ROLES[k].text}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <button className="btn-primary mt-5 h-12 px-6" disabled={busy || name.trim().length < 2}>{busy ? "Criando..." : "Criar acesso"}</button>
      </form>

      <section className="mt-8" aria-label="Quem tem acesso">
        <h2 className="mb-2 text-[17px] font-bold">Quem tem acesso</h2>
        {!list ? <div className="skeleton h-24 rounded-2xl" /> : list.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-black/15 px-4 py-8 text-center text-[14.5px] text-black/60">Só você, por enquanto.</p>
        ) : (
          <ul className="card divide-y divide-line">
            {list.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <Icon name={ROLES[p.role].icon} size={20} className={p.active ? "" : "opacity-40"} />
                <span className="min-w-0 flex-1 basis-40">
                  <b className={`block truncate text-[15px] ${p.active ? "" : "text-black/60"}`}>{p.name}</b>
                  <span className="text-[13.5px] text-black/60">{ROLES[p.role].name}. {!p.active ? "Bloqueado" : p.waiting ? "Ainda não abriu o link" : p.last_seen_at ? `Usou em ${new Date(p.last_seen_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}` : "Precisa de um link novo"}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <button disabled={busy} onClick={() => run(async () => { const d = await api(`/api/painel/pessoas/${p.id}`, { method: "PUT", body: { action: "link" } }); await show(p.name, d.link); })} className="btn-ghost h-10 px-3 text-[13.5px]">{p.active ? "Novo link" : "Liberar"}</button>
                  {p.active && <button disabled={busy} onClick={() => run(async () => { await api(`/api/painel/pessoas/${p.id}`, { method: "PUT", body: { active: false } }); toast(`${p.name} foi bloqueado`); })} className="btn-ghost h-10 px-3 text-[13.5px] text-red-700">Bloquear</button>}
                  <IconButton icon="trash" label={`Apagar o acesso de ${p.name}`} danger onClick={() => setDel(p)} />
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[13.5px] text-black/60">Bloquear ou criar um link novo desconecta o aparelho antigo na hora. Use quando alguém sair da equipe ou perder o celular.</p>
      </section>

      {del && <Confirm title={`Apagar o acesso de ${del.name}?`} text="O aparelho dessa pessoa sai do painel na hora." confirm="Apagar" danger onCancel={() => setDel(null)} onConfirm={() => { const p = del; setDel(null); run(async () => { await api(`/api/painel/pessoas/${p.id}`, { method: "DELETE" }); toast("Acesso apagado"); }); }} />}
      {link && (
        <Dialog label={`Link de ${link.name}`} onClose={() => setLink(null)}>
          <div className="overflow-y-auto p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <h3 className="text-[21px] font-extrabold">Acesso de {link.name}</h3>
            <p className="mt-1 text-[14.5px] text-black/65">Aponte a câmera do aparelho para o QR ou mande o link. Ele vale por 48 horas e funciona uma vez só.</p>
            <img src={link.qr} alt={`QR code de acesso de ${link.name}`} className="mx-auto mt-4 w-52 rounded-xl ring-1 ring-black/10" />
            <div className="mt-4 flex gap-2">
              <button onClick={() => navigator.clipboard.writeText(link.url).then(() => toast("Link copiado"))} className="btn-ghost h-12 flex-1"><Icon name="copy" size={17} /> Copiar</button>
              <a href={`https://wa.me/?text=${encodeURIComponent(`${link.name}, este é o seu acesso ao painel do ${r.name}: ${link.url}`)}`} target="_blank" rel="noopener" className="btn-primary h-12 flex-1">Mandar no WhatsApp</a>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
