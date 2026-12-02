"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigationItems = [
  { href: "/", label: "Dashboard" },
  { href: "/applications", label: "Applications" },
  { href: "/projects", label: "Projects" },
  { href: "/skills", label: "Skills" },
];

export default function Navigation({ userMenu }) {
  const pathname = usePathname() || "/";

  return (
    <nav>
      {navigationItems.map(({ href, label }) => {
        const isActive =
          href === "/"
            ? pathname === "/"
            : pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
          >
            {label}
          </Link>
        );
      })}
      {userMenu}
    </nav>
  );
}
