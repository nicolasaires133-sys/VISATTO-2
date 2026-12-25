"use client";
// Folhas de apoio do cardápio: montar o pedido da mesa, Wi-Fi da casa e ouvir o prato.
import { useEffect, useMemo, useState } from "react";
import Icon from "@/components/Icon";
import { brl, type Category, type PublicItem } from "@/lib/format";
import { montarMesa, type Line } from "@/lib/montar";
import { basePrice } from "@/lib/options";
import { tr, type Lang } from "@/lib/sell";
import type { T } from "./i18n";
import { CloseButton, Sheet, Stepper, Thumb } from "./parts";
import type { NaMesa } from "@/lib/juntar";

export function MontarSheet({ items, categories, lang, t, color, onClose, onOpen, onAdd, onSee }: { items: PublicItem[]; categories: Category[]; lang: Lang; t: T; color: string; onClose: () => void; onOpen: (i: PublicItem) => void; onAdd: (l: Line[]) => void; onSee: (l: NaMesa[]) => void }) {
  const [people, setPeople] = useState(2);
  const [seed, setSeed] = useState(1);
  const [veg, setVeg] = useState(false);
  const [off, setOff] = useState<string[]>([]);
  const hasVeg = useMemo(() => items.filter((i) => i.tags.some((x) => /^(vegetariano|vegano)$/i.test(x))).length >= 3, [items]);
  const list = useMemo(() => montarMesa(items, categories, people, seed, veg), [items, categories, people, seed, veg]);
  useEffect(() => setOff([]), [people, seed, veg]);
  const on = list.filter((l) => !off.includes(l.item.id));
  const total = on.reduce((s, l) => s + basePrice(l.item) * l.qty, 0);
  return (
    <Sheet onClose={onClose} label={t("buildTitle")}>
      <div className="overflow-y-auto p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="fs-22 font-extrabold leading-tight">{t("buildTitle")}</h3>
            <p className="mt-1 fs-14 text-black/60">{t("buildSub")}</p>
          </div>
          <CloseButton onClick={onClose} className="shrink-0" />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#efefeb] p-3.5">
          <span className="fs-15.5 font-bold">{t("buildPeople")}</span>
          <Stepper qty={people} min={1} onChange={(q) => setPeople(Math.max(1, Math.min(12, q)))} size="lg" />
        </div>
        {hasVeg && (
          <label className="mt-3 flex min-h-11 items-center gap-2.5 fs-15 font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-[var(--color-brand)]" checked={veg} onChange={(e) => setVeg(e.target.checked)} /> {t("buildVeg")}
          </label>
        )}
        {list.length === 0 && <p className="py-10 text-center text-black/55">{t("buildNone")}</p>}
        <ul className="mt-3 space-y-2" aria-live="polite">
          {list.map((l) => {
            const out = off.includes(l.item.id);
            return (
              <li key={l.item.id} className={`flex items-center gap-3 rounded-2xl bg-white p-2 pr-2.5 ring-1 ring-black/[0.08] transition-opacity ${out ? "opacity-45" : ""}`}>
                <button type="button" onClick={() => onOpen(l.item)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <Thumb item={l.item} className="h-14 w-14 shrink-0 rounded-xl" />
                  <span className="min-w-0">
                    <span className="line-clamp-2 block fs-15 font-semibold leading-tight">{l.qty > 1 ? `${l.qty}x ` : ""}{tr(l.item, lang).name}</span>
                    <span className="tnum fs-13.5 text-black/60">{brl(basePrice(l.item) * l.qty)}</span>
                  </span>
                </button>
                <button type="button" aria-pressed={!out} aria-label={tr(l.item, lang).name} onClick={() => setOff((o) => (out ? o.filter((x) => x !== l.item.id) : [...o, l.item.id]))} className="grid h-11 w-11 shrink-0 place-items-center rounded-full ring-1 ring-black/10" style={out ? undefined : { background: color, color: "#fff" }}>
                  <Icon name={out ? "plus" : "check"} size={18} stroke={2.4} />
                </button>
              </li>
            );
          })}
        </ul>
        {list.length > 0 && (
          <>
          {on.filter((l) => l.item.model).length >= 2 && <button type="button" onClick={() => onSee(on.filter((l) => l.item.model).map((l) => ({ glb: l.item.model!.glb, nome: tr(l.item, lang).name, qtd: l.qty })))} className="btn-dark mt-3 h-12 w-full"><Icon name="cube" size={18} /> {t("seeTable")}</button>}
          <button type="button" onClick={() => setSeed((s) => s + 1)} className="btn-ghost mt-2.5 h-11 w-full"><Icon name="refresh" size={17} /> {t("buildAgain")}</button>
          </>
        )}
      </div>
      {list.length > 0 && (
        <div className="border-t border-line bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button type="button" disabled={!on.length} onClick={() => onAdd(on)} className="btn min-h-[52px] w-full justify-between gap-3 px-5 py-2 fs-15.5 text-white disabled:opacity-40" style={{ background: color }}>
            <span className="whitespace-nowrap">{t("buildAdd")}</span>
            <span className="tnum text-right leading-tight">{brl(total)}{people > 1 && <span className="block whitespace-nowrap fs-12 font-semibold opacity-90">{t("each", { v: brl(Math.round(total / people)) })}</span>}</span>
          </button>
        </div>
      )}
    </Sheet>
  );
}

export function WifiSheet({ name, pass, t, onClose }: { name: string; pass: string; t: T; onClose: () => void }) {
  const [ok, setOk] = useState(false);
  return (
    <Sheet onClose={onClose} label={t("wifi")}>
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <h3 className="fs-22 font-extrabold">{t("wifi")}</h3>
          <CloseButton onClick={onClose} />
        </div>
        <dl className="mt-4 space-y-2.5">
          <div className="rounded-2xl bg-[#efefeb] p-4"><dt className="fs-13.5 text-black/60">{t("wifiNet")}</dt><dd className="fs-18 font-bold break-words">{name}</dd></div>
          {pass && <div className="rounded-2xl bg-[#efefeb] p-4"><dt className="fs-13.5 text-black/60">{t("wifiPass")}</dt><dd className="fs-18 font-bold break-all select-all">{pass}</dd></div>}
        </dl>
        {pass ? (
          <button type="button" className="btn-dark mt-4 h-12 w-full" onClick={async () => { try { await navigator.clipboard.writeText(pass); setOk(true); setTimeout(() => setOk(false), 2000); } catch {} }}>
            <Icon name={ok ? "check" : "copy"} size={17} /> {ok ? t("wifiCopied") : t("wifiCopy")}
          </button>
        ) : <p className="mt-3 fs-14 text-black/60">{t("wifiOpen")}</p>}
      </div>
    </Sheet>
  );
}

/** Lê o prato em voz alta, na língua do cardápio (voz do próprio celular). */
export function Ouvir({ text, lang, t }: { text: string; lang: Lang; t: T }) {
  const [can, setCan] = useState(false);
  const [on, setOn] = useState(false);
  useEffect(() => {
    setCan(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => { try { window.speechSynthesis?.cancel(); } catch {} };
  }, []);
  if (!can) return null;
  function play() {
    const s = window.speechSynthesis;
    s.cancel();
    if (on) return setOn(false);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "en" ? "en-US" : lang === "es" ? "es-ES" : "pt-BR";
    u.rate = 0.96;
    u.onend = u.onerror = () => setOn(false);
    setOn(true);
    s.speak(u);
  }
  return (
    <button type="button" onClick={play} aria-pressed={on} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-black/[0.06] px-3 fs-13 font-semibold text-black/75">
      <Icon name={on ? "pause" : "sound"} size={15} stroke={2} /> {on ? t("stopListen") : t("listen")}
    </button>
  );
}
