import type { Metadata } from "next";
import { ResetForm } from "@/components/site/ResetForm";

export const metadata: Metadata = { title: "Kata sandi baru" };

export default async function Page({ searchParams }: PageProps<"/atur-ulang-sandi">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : null;
  return <ResetForm token={token} invalid={sp.error === "INVALID_TOKEN"} />;
}
