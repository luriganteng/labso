import { Header } from "@/components/site/Header";
import { getSession, isAdminEmail } from "@/lib/session";
import { getUserState } from "@/lib/stats";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const session = await getSession();
  const state = session ? await getUserState(session.user.id) : null;
  return (
    <>
      <a href="#utama" className="skip">Lewati ke konten</a>
      <Header user={session ? { name: session.user.name } : null} state={state} isAdmin={isAdminEmail(session?.user.email)} />
      <div id="utama" className="site-main">{children}</div>
      <footer className="site-footer">
        <p>Lab SO · media belajar Sistem Operasi. Dibuat dengan Next.js, Better Auth, dan Drizzle.</p>
      </footer>
    </>
  );
}
