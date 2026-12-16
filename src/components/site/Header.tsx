import Link from "next/link";
import Image from "next/image";
import { Kernel } from "@/components/kernel/Kernel";
import { HeartsBar } from "@/components/Hearts";
import { NavLinks } from "./NavLinks";
import type { PublicState } from "@/lib/stats";

export function Header({
  user,
  state,
  isAdmin,
}: {
  user: { name: string } | null;
  state: PublicState | null;
  isAdmin: boolean;
}) {
  return (
    <header className="site-header">
      <div className="site-header-in">
        <Link href="/" className="brand" aria-label="Lab SO, beranda">
          <Kernel expr="senang" size={34} decorative />
          <span>Lab SO</span>
          <Image src="/logo-iti.png" width={32} height={32} className="campus-logo" alt="Logo ITI" />
        </Link>
        <NavLinks isAdmin={isAdmin} />
        <div className="header-right">
          {user && state ? (
            <>
              <span className="chip-stat" title="Hari beruntun" aria-label={`${state.streak} hari beruntun`}>🔥 <b className="mono">{state.streak}</b></span>
              <span className="chip-stat" title="Total XP" aria-label={`${state.xp} XP`}>⚡ <b className="mono">{state.xp}</b></span>
              <HeartsBar hearts={state.hearts} nextInMs={state.nextHeartInMs} />
              <Link href="/profil" className="avatar" aria-label={`Profil ${user.name}`}>{user.name.slice(0, 1).toUpperCase()}</Link>
            </>
          ) : (
            <>
              <Link href="/masuk" className="btn ghost sm">Masuk</Link>
              <Link href="/daftar" className="btn sm">Daftar</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
