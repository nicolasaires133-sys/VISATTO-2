"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import Icon from "@/components/Icon";
import Logo from "@/components/Logo";
import { ROLES, type RoleId } from "../../painel/funcoes";

export default function Entrar({ token }: { token: string }) {
  const [m, setM] = useState<{ name: string; role: RoleId; restaurant: string; ownerHere: boolean } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api("/api/acesso", { body: { token } }).then(setM).catch((e) => setErr(e.message)); }, [token]);
  async function enter() {
    setBusy(true);
    try {
      await api("/api/acesso", { body: { token, enter: true } });
      window.location.replace("/painel");
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  }
  return (
    <main className="grid min-h-dvh place-items-center bg-cream px-5">
      <div className="card w-full max-w-sm p-7 text-center">
        <Logo size={30} className="mx-auto justify-center" />
        {err ? (
          <p role="alert" className="mt-6 text-[16px]">{err}</p>
        ) : !m ? (
          <div className="skeleton mt-6 h-40 rounded-2xl" aria-busy="true" />
        ) : (
          <>
            <span className="mx-auto mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-ink text-white"><Icon name={ROLES[m.role].icon} size={26} /></span>
            <h1 className="mt-4 text-[24px] font-extrabold leading-tight">Olá, {m.name}</h1>
            <p className="mt-2 text-[15px] text-black/65">Este é o seu acesso ao painel do <b className="text-ink">{m.restaurant}</b>, como {ROLES[m.role].name.toLowerCase()}.</p>
            {m.ownerHere ? (
              <p className="mt-5 rounded-xl bg-amber-50 p-3.5 text-[14.5px] text-amber-950">Este aparelho já está com o acesso do dono. Abra o link no celular da pessoa.</p>
            ) : (
              <button onClick={enter} disabled={busy} className="btn-primary mt-6 h-[52px] w-full text-[16px]">{busy ? "Entrando..." : "Entrar neste aparelho"}</button>
            )}
          </>
        )}
      </div>
    </main>
  );
}
