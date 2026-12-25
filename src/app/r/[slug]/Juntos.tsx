"use client";
// Pratos juntos em 3D: o pedido inteiro na mesa ou dois tamanhos lado a lado.
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { isIOS } from "@/lib/iosAr";
import type { NaMesa } from "@/lib/juntar";
import type { Pino } from "@/lib/pinos";
import type { Superficie } from "@/lib/superficie";
import type { T } from "./i18n";
import { CloseButton, Sheet } from "./parts";

const DishViewer = dynamic(() => import("@/components/DishViewer"), { ssr: false });
export type Montado = { glb: string; usdz?: string; pins?: Pino[] };

/** Monta o modelo no celular. No iPhone também prepara a versão da câmera dele. */
export function useMontar(key: string, make: (() => Promise<Montado>) | null) {
  const [m, setM] = useState<Montado | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    setM(null); setErr(false);
    if (!key || !make) return;
    let alive = true;
    const urls: string[] = [];
    make().then(async (r) => {
      urls.push(r.glb);
      if (!alive) return URL.revokeObjectURL(r.glb);
      setM(r);
      if (isIOS()) {
        const { glbToUsdz } = await import("@/lib/client");
        const u = URL.createObjectURL(await glbToUsdz(r.glb));
        urls.push(u);
        if (alive) setM({ ...r, usdz: u }); else URL.revokeObjectURL(u);
      }
    }).catch(() => alive && setErr((e) => e || !urls.length));
    return () => { alive = false; setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), 1500); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return { m, err };
}

export function Montando({ t, err, height = 300 }: { t: T; err: boolean; height?: number }) {
  return (
    <div role="status" className="grid place-items-center rounded-2xl bg-black/[0.05] p-6 text-center" style={{ height }}>
      {err ? <p className="fs-14.5 text-black/65">{t("joinFail")}</p> : (
        <div><span className="mx-auto flex w-fit gap-1.5">{[0, 1, 2].map((i) => <i key={i} className="dot h-2.5 w-2.5 rounded-full" style={{ background: "var(--accent-ink)" }} />)}</span><p className="mt-3 fs-14.5 font-semibold text-black/70">{t("joining")}</p></div>
      )}
    </div>
  );
}

export function JuntosSheet({ list, title, sub, t, color, surface, ar = true, onClose }: { list: NaMesa[]; title: string; sub: string; t: T; color: string; surface?: Superficie; ar?: boolean; onClose: () => void }) {
  const { m, err } = useMontar(list.map((l) => `${l.glb}+${l.meia ?? ""}x${l.qtd ?? 1}`).join("|"), () => import("@/lib/juntar").then((j) => j.juntos(list)));
  return (
    <Sheet onClose={onClose} label={title}>
      <div className="overflow-y-auto p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div><h3 className="fs-22 font-extrabold leading-tight">{title}</h3><p className="mt-1 fs-14 text-black/60">{sub}</p></div>
          <CloseButton onClick={onClose} className="shrink-0" />
        </div>
        {m ? <DishViewer model={m} alt={list.map((l) => l.nome).join(", ")} color={color} height={360} hideDims hot={false} surface={surface} orbit="0deg 48deg 104%" showArButton={ar} arText={{ searching: t("arSearching"), hint: t("arHint"), drag: t("arDrag"), top: t("viewTop"), side: t("viewSide"), close: t("viewClose"), inside: t("whichDish") }} /> : <Montando t={t} err={err} height={360} />}
      </div>
    </Sheet>
  );
}
