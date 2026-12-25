"use client";
// Para a visita: a equipe mostra ao dono o cardápio já com o nome dele e manda o link na hora.
import Link from "next/link";
import { useState } from "react";
import Icon from "@/components/Icon";
import MontarPrevia from "@/components/MontarPrevia";
import { usePainel } from "../../ctx";
import { Notice, PageHead } from "../../ui";

export default function PreviaEquipe() {
  const { team, toast } = usePainel();
  const [v, setV] = useState({ casa: "", url: "" });
  const [fone, setFone] = useState("");
  if (!team) return <Notice tone="warn">Esta tela é da administração da Visatto.</Notice>;
  const texto = `Olá! Montei uma prévia do cardápio digital com o nome de vocês: ${v.casa}. Abra no celular, escolha um prato e toque em Ver na minha mesa: ${v.url}\n\nOs pratos são de exemplo. Os seus a gente faz em 3D, no tamanho real.`;
  const n = fone.replace(/\D/g, "");
  return (
    <div>
      <PageHead title="Prévia para o cliente" sub="Mostre o cardápio com o nome do restaurante antes de vender. Nada é gravado."><Link href="/painel/equipe" className="btn-ghost h-11">Voltar</Link></PageHead>
      <div className="card mt-6 p-5 md:p-8"><MontarPrevia onChange={setV} /></div>
      {v.url && (
        <div className="card mt-4 flex flex-wrap items-end gap-3 p-5">
          <div className="min-w-0 flex-1 basis-52"><label className="label" htmlFor="pv-fone">WhatsApp do dono (opcional)</label><input id="pv-fone" className="input" inputMode="tel" value={fone} onChange={(e) => setFone(e.target.value)} placeholder="(11) 99999-9999" /></div>
          <a className="btn-primary h-12" target="_blank" rel="noopener" href={`https://wa.me/${n.length >= 10 ? (n.startsWith("55") && n.length > 11 ? n : `55${n}`) : ""}?text=${encodeURIComponent(texto)}`}><Icon name="chat" size={18} /> Mandar no WhatsApp</a>
          <button type="button" className="btn-ghost h-12" onClick={async () => { try { await navigator.clipboard.writeText(v.url); toast("Link copiado"); } catch {} }}><Icon name="copy" size={17} /> Copiar link</button>
        </div>
      )}
    </div>
  );
}
