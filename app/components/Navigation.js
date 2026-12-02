"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navigationItems = [
  { href: "/", label: "Dashboard" },
  { href: "/applications", label: "Applications" },
  { href: "/projects", label: "Projects" },
  { href: "/skills", label: "Skills" },
];

// The nav bar. The links that need the current URL sit inside Suspense, because
// Next.js requires that for usePathname(). Until the URL is known, the fallback shows
// the same links with none bolded, so the nav never disappears.
export default function Navigation({ userMenu }) {
  return (
    <nav>
      <Suspense fallback={<NavigationLinks pathname={null} />}>
        <CurrentNavigationLinks />
      </Suspense>
      {userMenu}
    </nav>
  );
}

function CurrentNavigationLinks() {
  return <NavigationLinks pathname={usePathname() || "/"} />;
}

// The four links, with the current page marked by aria-current, which the CSS bolds.
function NavigationLinks({ pathname }) {
  return navigationItems.map(({ href, label }) => {
    const isActive =
      pathname !== null &&
      (href === "/"
        ? pathname === "/"
        : pathname === href || pathname.startsWith(`${href}/`));

    return (
      <Link key={href} href={href} aria-current={isActive ? "page" : undefined}>
        {label}
      </Link>
    );
  });
}
