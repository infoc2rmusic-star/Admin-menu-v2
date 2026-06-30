"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import type { AppRole, RolePermissionRecord } from "@/lib/types";
import { canAccessHub, hubDefinitions } from "@/lib/hubs";

function actionForPath(pathname: string, role: AppRole, permissions?: RolePermissionRecord | null) {
  const hubMatch = pathname.match(/^\/dashboard\/hubs\/([^/]+)/);
  if (hubMatch) {
    const slug = hubMatch[1];
    if (slug === "manager") return { href: "/dashboard/releases/new", label: "Submit release" };
    if (slug === "mrla") return { href: `${pathname}#manager-submissions`, label: "Review submissions" };
    if (slug === "finance") return { href: "/dashboard/royalties", label: "Open royalties" };
    return { href: `${pathname}#hub-task-form`, label: "Add hub task" };
  }

  if (pathname.startsWith("/dashboard/messages")) return { href: "/dashboard/messages", label: "New message" };
  if (pathname.startsWith("/dashboard/team/course-creator")) return { href: "/dashboard/team/course-creator", label: "Open AI assistant" };
  if (pathname.startsWith("/dashboard/team")) return { href: "/dashboard/team", label: "Manage accounts" };
  if (pathname.startsWith("/dashboard/royalties")) return { href: "/dashboard/royalties", label: "Open calculator" };
  if (pathname.startsWith("/dashboard/releases")) return { href: "/dashboard/releases/new", label: "Submit release" };

  const firstHub = hubDefinitions.find((hub) => canAccessHub(role, hub, permissions));
  if (firstHub) return { href: `/dashboard/hubs/${firstHub.slug}`, label: "Open hub" };
  return { href: "/dashboard/releases/new", label: "Submit release" };
}

export function DashboardQuickAction({ role, permissions }: { role: AppRole; permissions?: RolePermissionRecord | null }) {
  const pathname = usePathname();
  const action = actionForPath(pathname, role, permissions);
  return (
    <Link className="button primary" href={action.href}>
      <Plus size={17} />
      {action.label}
    </Link>
  );
}
