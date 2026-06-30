"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { LogOut, LayoutDashboard, MessageSquare, Disc3, CalendarDays, FileSignature, ContactRound, CalendarPlus } from "lucide-react";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/app/actions/auth";
import { BrandLogo } from "@/components/brand-logo";
import { roleLabels, type Profile } from "@/lib/types";

const navItems = [
  { href: "/artist#overview", label: "Overview", icon: LayoutDashboard },
  { href: "/artist#releases", label: "Releases", icon: Disc3 },
  { href: "/artist#bookings", label: "Bookings", icon: CalendarPlus },
  { href: "/artist#schedule", label: "Schedule", icon: CalendarDays },
  { href: "/artist#contracts", label: "Contracts", icon: FileSignature },
  { href: "/artist#contacts", label: "Contacts", icon: ContactRound },
  { href: "/artist#messages", label: "Messages", icon: MessageSquare },
];

export function ArtistShell({ profile, demo, children }: { profile: Profile; demo: boolean; children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="artist-shell">
      <aside className="artist-sidebar">
        <Link className="workspace-brand artist-brand" href="/artist">
          <BrandLogo />
          <span>
            <strong>Artist Portal</strong>
            <small>Private access workspace</small>
          </span>
        </Link>
        <nav className="workspace-nav artist-nav" aria-label="Artist navigation">
          <p>Portal</p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === "/artist"
              ? item.href === "/artist#overview"
              : pathname.startsWith(item.href.split("#")[0]);
            return (
              <a className={active ? "active" : ""} href={item.href} key={item.href}>
                <Icon size={18} />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>
        <div className="sidebar-account artist-account">
          <span className="avatar-fallback">{profile.full_name.charAt(0).toUpperCase()}</span>
          <span>
            <strong>{profile.full_name}</strong>
            <small>{roleLabels[profile.role]}</small>
          </span>
          {demo ? <em>Preview</em> : null}
        </div>
        <form action={signOutAction}>
          <button className="sidebar-signout" type="submit">
            <LogOut size={17} />
            {demo ? "Exit preview" : "Sign out"}
          </button>
        </form>
      </aside>
      <main className="artist-main">
        <header className="topbar artist-topbar">
          <div>
            <strong>Artist workspace</strong>
            <span>Release, schedule, and communication view</span>
          </div>
          <div className="topbar-actions">
            <Link className="button" href="/artist#messages">Message team</Link>
          </div>
        </header>
        <div className="dashboard-content artist-content">{children}</div>
      </main>
    </div>
  );
}
