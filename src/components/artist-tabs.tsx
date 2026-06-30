"use client";

import Link from "next/link";
import { CalendarDays, ContactRound, FileSignature } from "lucide-react";
import { usePathname } from "next/navigation";

export function ArtistTabs({ artistId }: { artistId: string }) {
  const pathname = usePathname();
  const tabs = [
    { href: `/dashboard/artists/${artistId}/calendar`, label: "Calendar", icon: CalendarDays },
    { href: `/dashboard/artists/${artistId}/contracts`, label: "Contracts", icon: FileSignature },
    { href: `/dashboard/artists/${artistId}/contact`, label: "Contact Info", icon: ContactRound },
  ];
  return <nav className="artist-tabs" aria-label="Artist workspace tabs">{tabs.map((tab) => { const Icon = tab.icon; return <Link className={pathname === tab.href ? "active" : ""} href={tab.href} key={tab.href}><Icon size={16} />{tab.label}</Link>; })}</nav>;
}

