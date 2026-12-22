"use client";
// Se uma tela quebrar (internet, banco fora do ar), a pessoa vê um aviso claro e um botão para tentar de novo.
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="grid min-h-dvh place-items-center bg-white p-6 text-center">
      <div>
        <h1 className="text-2xl font-extrabold">Não deu para abrir agora</h1>
        <p className="mt-2 text-black/60">Pode ser a internet ou uma instabilidade rápida. Tente de novo em alguns segundos.</p>
        <button type="button" onClick={() => { reset(); window.location.reload(); }} className="btn-primary mt-5">Tentar de novo</button>
      </div>
    </main>
  );
}
