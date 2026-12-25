"use client";
// Equipe: marca os ingredientes no prato em 3D. Escreve o nome, toca no lugar e salva.
import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import Icon from "@/components/Icon";
import type { DishModel } from "@/components/DishViewer";
import type { Pino } from "@/lib/pinos";

const DishViewer = dynamic(() => import("@/components/DishViewer"), { ssr: false });

export default function Pinos({ model, name, initial, onSave }: { model: DishModel; name: string; initial: Pino[]; onSave: (p: Pino[]) => Promise<void> }) {
  const [pins, setPins] = useState(initial);
  const [t, setT] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const down = useRef<[number, number] | null>(null);
  const armed = t.trim().length > 1 && pins.length < 8;
  function put(e: React.PointerEvent) {
    const d = down.current;
    down.current = null;
    const mv = (e.target as HTMLElement).closest?.("model-viewer") as any;
    // arrastou para girar: não marca
    if (!armed || !mv || !d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 6) return;
    const h = mv.positionAndNormalFromPoint(e.clientX, e.clientY);
    if (!h) return setMsg("Toque em cima do prato.");
    const v = (o: any): [number, number, number] => [o.x, o.y, o.z];
    setPins([...pins, { t: t.trim().slice(0, 40), p: v(h.position), n: v(h.normal) }]);
    setT("");
    setMsg("");
  }
  return (
    <div className="space-y-3 rounded-2xl p-4 ring-1 ring-black/10">
      <p className="text-[15px] font-bold">Ingredientes no 3D</p>
      <p className="text-[13.5px] text-black/60">Escreva o ingrediente e toque no lugar dele no prato. O cliente toca no ponto e vê o nome.</p>
      <input className="input" aria-label="Nome do ingrediente" maxLength={40} value={t} onChange={(e) => setT(e.target.value)} placeholder="Ex.: Muçarela de búfala" />
      <div onPointerDownCapture={(e) => (down.current = [e.clientX, e.clientY])} onPointerUpCapture={put} className={armed ? "cursor-crosshair rounded-2xl ring-2 ring-brand" : ""}>
        <DishViewer key={pins.length} model={{ ...model, pins }} alt={name} height={300} hideDims showArButton={false} />
      </div>
      {armed && <p className="text-[13.5px] font-semibold text-brand" role="status">Agora toque no lugar de “{t.trim()}”.</p>}
      {pins.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {pins.map((p, i) => (
            <li key={i} className="inline-flex items-center gap-1 rounded-full bg-black/[0.06] pl-3 text-[13.5px] font-semibold">{p.t}<button type="button" aria-label={`Tirar ${p.t}`} onClick={() => setPins(pins.filter((_, k) => k !== i))} className="grid h-9 w-9 place-items-center"><Icon name="close" size={13} /></button></li>
          ))}
        </ul>
      )}
      {msg && <p className="text-[13.5px] text-red-700" role="alert">{msg}</p>}
      <button type="button" disabled={busy} className="btn-dark h-11" onClick={async () => { setBusy(true); try { await onSave(pins); setMsg(""); } catch (e: any) { setMsg(e.message); } setBusy(false); }}>{busy ? "Salvando..." : "Salvar ingredientes"}</button>
    </div>
  );
}
