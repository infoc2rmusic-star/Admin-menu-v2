"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/dashboard/team", label: "Access & approvals" },
  { href: "/dashboard/team/course-creator", label: "AI assistant" },
];

export function AdminTabs() {
  const pathname = usePathname();

  return (
    <nav className="section-tabs" aria-label="Admin tools">
      {tabs.map((tab) => {
        const active = tab.href === "/dashboard/team"
          ? pathname === tab.href
          : pathname.startsWith(tab.href);
        return (
          <Link className={active ? "active" : ""} href={tab.href} key={tab.href}>
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
