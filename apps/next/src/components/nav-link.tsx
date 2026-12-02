"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const active = usePathname() === href;
  return (
    <Link className={active ? "nav-link active" : "nav-link"} href={href}>
      {children}
    </Link>
  );
}
