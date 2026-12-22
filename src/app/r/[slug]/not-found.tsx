import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-white p-6 text-center">
      <div>
        <h1 className="text-2xl font-extrabold">Cardápio não encontrado</h1>
        <p className="mt-2 text-black/60">Confira se o link ou o QR code está certo.</p>
        <Link href="/" className="btn-ghost mt-5">Conhecer o Visatto</Link>
      </div>
    </main>
  );
}
