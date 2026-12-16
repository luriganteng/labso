import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SIM_META } from "@/components/sim/meta";
import { SimStage } from "@/components/sim/SimStage";

export function generateStaticParams() {
  return SIM_META.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: PageProps<"/simulasi/[id]">): Promise<Metadata> {
  const { id } = await params;
  const m = SIM_META.find((s) => s.id === id);
  return { title: m ? `Simulasi ${m.title}` : "Simulasi" };
}

export default async function SimPage({ params }: PageProps<"/simulasi/[id]">) {
  const { id } = await params;
  const m = SIM_META.find((s) => s.id === id);
  if (!m) notFound();
  return (
    <main className="wrap">
      <header style={{ marginBottom: 6 }}>
        <h1>{m.title}</h1>
        <p className="muted">{m.blurb}</p>
      </header>
      <SimStage id={m.id} />
    </main>
  );
}
