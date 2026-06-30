import { roleLabels, type AppRole, type PermissionPreviewResult, type RolePermissionRecord } from "@/lib/types";

export const defaultHubSlugs = [
  "admin",
  "artist",
  "management",
  "bookings",
  "ar",
  "release-ops",
  "distribution",
  "mrla",
  "rights",
  "contracts",
  "finance",
  "merch",
  "media",
  "tasks",
  "marketing",
  "creative",
  "production",
  "catalog",
  "culture",
  "network",
  "sports",
  "gaming",
  "comedy",
  "sub-labels",
  "hr",
] as const;

const makePermission = (
  role: AppRole,
  description: string,
  allowed_hubs: string[],
  flags: Partial<Omit<RolePermissionRecord, "role" | "label" | "description" | "allowed_hubs">> = {},
): RolePermissionRecord => ({
  role,
  label: roleLabels[role],
  description,
  allowed_hubs,
  can_manage_users: flags.can_manage_users ?? false,
  can_manage_roles: flags.can_manage_roles ?? false,
  can_manage_artist_access: flags.can_manage_artist_access ?? false,
  can_edit_hub_builder: flags.can_edit_hub_builder ?? false,
  can_use_ai_assistant: flags.can_use_ai_assistant ?? true,
  can_view_audit_logs: flags.can_view_audit_logs ?? false,
  can_view_private_artist_data: flags.can_view_private_artist_data ?? false,
});

export const defaultRolePermissions: Record<AppRole, RolePermissionRecord> = {
  owner: makePermission(
    "owner",
    "Full system ownership across every hub, user, and security surface.",
    [...defaultHubSlugs],
    {
      can_manage_users: true,
      can_manage_roles: true,
      can_manage_artist_access: true,
      can_edit_hub_builder: true,
      can_view_audit_logs: true,
      can_view_private_artist_data: true,
    },
  ),
  admin: makePermission(
    "admin",
    "Full administrative control over access, hub configuration, and audit review.",
    [...defaultHubSlugs],
    {
      can_manage_users: true,
      can_manage_roles: true,
      can_manage_artist_access: true,
      can_edit_hub_builder: true,
      can_view_audit_logs: true,
      can_view_private_artist_data: true,
    },
  ),
  hr: makePermission(
    "hr",
    "Access to onboarding, approvals, people operations, and artist assignment support.",
    ["admin", "artist", "management", "tasks", "hr"],
    {
      can_manage_users: true,
      can_manage_artist_access: true,
      can_view_audit_logs: true,
      can_view_private_artist_data: true,
    },
  ),
  artist: makePermission(
    "artist",
    "Artist-facing portal access for releases, contracts, tasks, and communication.",
    ["artist", "bookings", "release-ops", "distribution", "rights", "media", "merch", "tasks"],
    {
      can_use_ai_assistant: true,
      can_view_private_artist_data: true,
    },
  ),
  manager: makePermission(
    "manager",
    "Artist management access across scheduling, release prep, and handoffs.",
    ["artist", "management", "bookings", "release-ops", "distribution", "mrla", "rights", "finance", "media", "merch", "tasks", "catalog"],
    {
      can_manage_artist_access: true,
      can_use_ai_assistant: true,
      can_view_private_artist_data: true,
    },
  ),
  sub_label_manager: makePermission(
    "sub_label_manager",
    "Imprint oversight with release, finance, and artist coordination surfaces.",
    ["management", "release-ops", "distribution", "mrla", "rights", "finance", "tasks", "catalog"],
    {
      can_manage_artist_access: true,
      can_use_ai_assistant: true,
      can_view_private_artist_data: true,
    },
  ),
  rights_admin: makePermission(
    "rights_admin",
    "Clearance, licensing, and registration access across rights-sensitive surfaces.",
    ["mrla", "rights", "release-ops", "finance", "tasks", "catalog"],
    {
      can_manage_artist_access: true,
      can_view_audit_logs: true,
      can_view_private_artist_data: true,
    },
  ),
  distribution: makePermission(
    "distribution",
    "Distribution readiness, delivery, and launch monitoring access.",
    ["distribution", "release-ops", "tasks", "catalog"],
    {
      can_use_ai_assistant: true,
    },
  ),
  ar: makePermission(
    "ar",
    "A&R discovery, evaluation, and roster recommendation access.",
    ["ar", "artist", "management", "tasks", "catalog"],
    {
      can_manage_artist_access: true,
      can_use_ai_assistant: true,
      can_view_private_artist_data: true,
    },
  ),
  release_ops: makePermission(
    "release_ops",
    "Release execution, metadata review, and cross-hub handoff access.",
    ["release-ops", "mrla", "rights", "distribution", "tasks", "catalog"],
    {
      can_manage_artist_access: true,
      can_use_ai_assistant: true,
      can_view_private_artist_data: true,
    },
  ),
  marketing: makePermission(
    "marketing",
    "Campaign planning, content, and growth workflows for releases and artists.",
    ["bookings", "media", "merch", "artist", "release-ops", "tasks", "catalog"],
    {
      can_use_ai_assistant: true,
      can_view_private_artist_data: true,
    },
  ),
  creative: makePermission(
    "creative",
    "Creative production, asset delivery, and approval workflow access.",
    ["bookings", "media", "merch", "artist", "release-ops", "tasks"],
    {
      can_use_ai_assistant: true,
      can_view_private_artist_data: true,
    },
  ),
  production: makePermission(
    "production",
    "Production scheduling and media delivery access.",
    ["bookings", "media", "merch", "artist", "release-ops", "tasks"],
    {
      can_use_ai_assistant: true,
      can_view_private_artist_data: true,
    },
  ),
  finance: makePermission(
    "finance",
    "Financial visibility for royalties, contracts, and release planning.",
    ["finance", "rights", "release-ops", "tasks", "catalog"],
    {
      can_view_audit_logs: true,
      can_use_ai_assistant: true,
    },
  ),
  catalog: makePermission(
    "catalog",
    "Catalog, document, and metadata control across releases and assets.",
    ["catalog", "rights", "release-ops", "tasks", "artist"],
    {
      can_use_ai_assistant: true,
      can_view_private_artist_data: true,
    },
  ),
  culture: makePermission(
    "culture",
    "Culture programming and media operations access.",
    ["culture", "media", "tasks"],
    {
      can_use_ai_assistant: true,
      can_view_private_artist_data: true,
    },
  ),
  network: makePermission(
    "network",
    "Network-wide programming access for sports, gaming, and comedy hubs.",
    ["network", "sports", "gaming", "comedy", "media", "tasks"],
    {
      can_use_ai_assistant: true,
      can_view_private_artist_data: true,
    },
  ),
  sports: makePermission(
    "sports",
    "Sports programming, schedules, and broadcast support access.",
    ["sports", "media", "tasks"],
    {
      can_use_ai_assistant: true,
    },
  ),
  gaming: makePermission(
    "gaming",
    "Gaming programming, streams, and community operations access.",
    ["gaming", "media", "tasks"],
    {
      can_use_ai_assistant: true,
    },
  ),
  comedy: makePermission(
    "comedy",
    "Comedy programming, events, and content operations access.",
    ["comedy", "media", "tasks"],
    {
      can_use_ai_assistant: true,
    },
  ),
};

export function getRolePermission(role: AppRole): RolePermissionRecord {
  return defaultRolePermissions[role];
}

export function getAllowedHubSlugs(role: AppRole) {
  if (role === "owner" || role === "admin") return [...defaultHubSlugs];
  return defaultRolePermissions[role].allowed_hubs;
}

export function canAccessHubSlug(role: AppRole, hubSlug: string) {
  return role === "owner" || role === "admin" || getAllowedHubSlugs(role).includes(hubSlug);
}

export function buildPermissionPreview(role: AppRole, artistName?: string | null): PermissionPreviewResult[] {
  const permission = getRolePermission(role);
  return [
    {
      label: "Manage users",
      allowed: permission.can_manage_users,
      reason: permission.can_manage_users ? "Role can manage accounts" : "Role cannot manage accounts",
    },
    {
      label: "Artist access",
      allowed: permission.can_manage_artist_access,
      reason: permission.can_manage_artist_access
        ? artistName ? `Assigned artist access is available for ${artistName}` : "Artist assignment tools are available"
        : "Role cannot assign artist access",
    },
    {
      label: "Hub builder",
      allowed: permission.can_edit_hub_builder,
      reason: permission.can_edit_hub_builder ? "Role can change hub fields and columns" : "Hub builder is locked",
    },
    {
      label: "AI assistant",
      allowed: permission.can_use_ai_assistant,
      reason: permission.can_use_ai_assistant ? "Assistant suggestions are available" : "Assistant access is disabled",
    },
  ];
}
