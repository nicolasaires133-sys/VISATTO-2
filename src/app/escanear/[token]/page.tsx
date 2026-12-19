// O escâner do dono foi desligado: os pratos em 3D agora são feitos pela equipe do Visatto.
import Link from "next/link";

export const metadata = { title: "Cardápio 3D — Visatto" };

export default function Page() {
  return (
    <main className="grid min-h-svh place-items-center bg-[#07090d] px-6 text-center text-white">
      <div className="max-w-sm">
        <h1 className="font-display text-[26px] font-bold">O 3D agora é feito pela nossa equipe</h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-white/65">Não é mais preciso escanear o prato. Peça o 3D na aba 3D do prato, no painel.</p>
        <Link href="/painel/cardapio" className="mt-6 inline-block rounded-full bg-white px-6 py-3 font-semibold text-[#07090d]">Abrir o painel</Link>
      </div>
    </main>
  );
}
