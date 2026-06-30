import { redirect } from "next/navigation";
import { demoProfile } from "@/lib/demo-data";
import { defaultRolePermissions } from "@/lib/permissions";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { AccessContext, AppRole, Profile, RolePermissionRecord } from "@/lib/types";

export const adminRoles: AppRole[] = ["owner", "admin"];

export function isAdminRole(role: AppRole) {
  return adminRoles.includes(role);
}

export function getLandingPath(role: AppRole) {
  return role === "artist" ? "/artist" : "/dashboard";
}

export async function getAccessContext(): Promise<AccessContext | null> {
  if (!isSupabaseConfigured()) {
    return {
      userId: demoProfile.id,
      profile: demoProfile,
      demo: true,
      permissions: defaultRolePermissions[demoProfile.role],
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "id,email,full_name,role,approved,avatar_url,created_at,artist_memberships(artist_id,artists(id,name))",
    )
    .eq("id", user.id)
    .maybeSingle();

  const fallback: Profile = {
    id: user.id,
    email: user.email || "",
    full_name: String(user.user_metadata?.full_name || user.email || "Team member"),
    role: "artist",
    approved: false,
  };

  const activeProfile = (profile as Profile | null) || fallback;
  let permissions: RolePermissionRecord = defaultRolePermissions[activeProfile.role];
  try {
    const { data: permissionsRow } = await supabase
      .from("role_permissions")
      .select("*")
      .eq("role", activeProfile.role)
      .maybeSingle();
    if (permissionsRow) {
      permissions = permissionsRow as RolePermissionRecord;
    }
  } catch {
    permissions = defaultRolePermissions[activeProfile.role];
  }

  return {
    userId: user.id,
    profile: activeProfile,
    demo: false,
    permissions,
  };
}

export async function requireAccess() {
  const access = await getAccessContext();
  if (!access) redirect("/login");
  return access;
}

export async function requireAdmin() {
  const access = await requireAccess();
  if (!isAdminRole(access.profile.role)) redirect("/dashboard");
  return access;
}
