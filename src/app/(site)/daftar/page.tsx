import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/site/AuthForm";
import { googleEnabled } from "@/lib/auth";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Daftar" };

export default async function Page() {
  if (await getSession()) redirect("/belajar");
  return <AuthForm mode="daftar" google={googleEnabled} />;
}
