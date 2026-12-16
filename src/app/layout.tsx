import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/figtree";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { KernelProvider } from "@/components/kernel/KernelProvider";
import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/stats";

export const metadata: Metadata = {
  title: { default: "Lab SO: belajar Sistem Operasi", template: "%s · Lab SO" },
  description:
    "Belajar Sistem Operasi dengan materi singkat, kuis bergaya Duolingo, dan simulasi interaktif. Ditemani maskot Kernel.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2F5FB" },
    { media: "(prefers-color-scheme: dark)", color: "#0A1020" },
  ],
};

// Terapkan tema tamu sebelum paint agar tidak berkedip.
const themeScript = `try{var s=JSON.parse(localStorage.getItem("so-settings-v1")||"{}");if(s.theme==="light"||s.theme==="dark")document.documentElement.setAttribute("data-theme",s.theme)}catch(e){}`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await getSession();
  const settings = session ? await getSettings(session.user.id) : null;
  return (
    <html lang="id" data-theme={settings && settings.theme !== "system" ? settings.theme : undefined} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AppProvider initial={settings} loggedIn={!!session}>
          <KernelProvider>{children}</KernelProvider>
        </AppProvider>
      </body>
    </html>
  );
}
