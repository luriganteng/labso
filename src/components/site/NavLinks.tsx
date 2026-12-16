"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const items: [string, string][] = [
    ["/belajar", "Belajar"],
    ["/simulasi", "Simulasi"],
    ["/profil", "Profil"],
    ...(isAdmin ? ([["/admin", "Admin"]] as [string, string][]) : []),
  ];
  return (
    <nav className="nav" aria-label="Navigasi utama">
      {items.map(([href, label]) => (
        <Link key={href} href={href} className={path.startsWith(href) ? "on" : ""} aria-current={path.startsWith(href) ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
