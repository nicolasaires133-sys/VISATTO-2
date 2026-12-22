import Link from "next/link";
import Logo from "@/components/Logo";

export const metadata = { title: "Página não encontrada — Visatto" };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-white p-6 text-center">
      <div>
        <Logo size={30} className="mx-auto justify-center" />
        <h1 className="mt-6 text-2xl font-extrabold">Página não encontrada</h1>
        <p className="mt-2 text-black/60">O endereço pode ter mudado ou estar digitado errado.</p>
        <Link href="/" className="btn-primary mt-5">Ir para o início</Link>
      </div>
    </main>
  );
}
