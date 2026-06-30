"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeDollarSign, BriefcaseBusiness, CalendarDays, Clapperboard, Disc3, FileArchive, Gamepad2, Headphones, Landmark, LayoutDashboard, ListTodo, LogOut, Megaphone, MessageSquare, Mic2, Network, Palette, RadioTower, Scale, Settings, ShieldCheck, ShoppingBag, Trophy, Users, WalletCards, type LucideIcon } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { BrandLogo } from "@/components/brand-logo";
import type { AccessContext, AppRole } from "@/lib/types";
import { roleLabels } from "@/lib/types";
import { canAccessHub, hubDefinitions, hubGroups, type HubIcon } from "@/lib/hubs";

const primaryItems: Array<{ href: string; label: string; icon: LucideIcon; roles?: AppRole[] }> = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/artists", label: "Artists", icon: Users },
  { href: "/dashboard/bookings", label: "Bookings", icon: CalendarDays, roles: ["owner", "admin", "manager", "marketing", "creative", "production"] },
  { href: "/dashboard/releases", label: "Releases", icon: Disc3 },
  { href: "/dashboard/distribution", label: "Distribution", icon: RadioTower, roles: ["owner", "admin", "manager", "distribution", "release_ops"] },
  { href: "/dashboard/messages", label: "Messages", icon: MessageSquare },
  { href: "/dashboard/royalties", label: "Royalties", icon: BadgeDollarSign },
  { href: "/dashboard/team", label: "Admin Control Center", icon: ShieldCheck, roles: ["owner", "admin"] },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

const hubIcons: Record<HubIcon, LucideIcon> = {
  briefcase: BriefcaseBusiness,
  calendar: CalendarDays,
  catalog: FileArchive,
  culture: Landmark,
  disc: Disc3,
  film: Clapperboard,
  game: Gamepad2,
  headphones: Headphones,
  marketing: Megaphone,
  mic: Mic2,
  network: Network,
  palette: Palette,
  rights: Scale,
  radio: RadioTower,
  shop: ShoppingBag,
  shield: ShieldCheck,
  sports: Trophy,
  tasks: ListTodo,
  users: Users,
  wallet: WalletCards,
};

export function DashboardNav({ access }: { access: AccessContext }) {
  const pathname = usePathname();
  const { profile, demo, permissions } = access;
  const visiblePrimary = primaryItems.filter((item) => !item.roles || item.roles.includes(profile.role));
  return (
    <aside className="sidebar">
      <Link className="workspace-brand" href="/dashboard">
        <BrandLogo />
        <span><strong>C2R Music</strong><small>Admin platform</small></span>
      </Link>
      <nav className="workspace-nav" aria-label="Dashboard navigation">
        <p>Workspace</p>
        {visiblePrimary.map((item) => { const Icon = item.icon; const active = item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href); return <Link className={active ? "active" : ""} href={item.href} key={item.href}><Icon size={18} /><span>{item.label}</span></Link>; })}
        {hubGroups.map((group) => {
          const hubs = hubDefinitions.filter((hub) => hub.group === group && canAccessHub(profile.role, hub, permissions));
          if (!hubs.length) return null;
          return <Fragment key={group}><p>{group}</p>{hubs.map((hub) => { const Icon = hubIcons[hub.icon]; const href = `/dashboard/hubs/${hub.slug}`; return <Link className={pathname === href ? "active" : ""} href={href} key={hub.slug}><Icon size={18} /><span>{hub.label}</span></Link>; })}</Fragment>;
        })}
      </nav>
      <div className="sidebar-account"><span className="avatar-fallback">{profile.full_name.charAt(0).toUpperCase()}</span><span><strong>{profile.full_name}</strong><small>{roleLabels[profile.role]}</small></span>{demo ? <em>Preview</em> : null}</div>
      <form action={signOutAction}><button className="sidebar-signout" type="submit"><LogOut size={17} />{demo ? "Exit preview" : "Sign out"}</button></form>
    </aside>
  );
}
