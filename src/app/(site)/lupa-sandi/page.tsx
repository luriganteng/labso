import type { Metadata } from "next";
import { ForgotForm } from "@/components/site/ForgotForm";

export const metadata: Metadata = { title: "Lupa kata sandi" };

export default function Page() {
  return <ForgotForm />;
}
