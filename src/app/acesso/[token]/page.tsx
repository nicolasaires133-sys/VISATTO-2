import type { Metadata } from "next";
import Entrar from "./Entrar";
export const metadata: Metadata = { title: "Acesso da equipe · Visatto", robots: { index: false }, referrer: "no-referrer" };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return <Entrar token={(await params).token} />;
}
