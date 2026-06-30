import type { AppRole, RolePermissionRecord } from "@/lib/types";
import { canAccessHubSlug } from "@/lib/permissions";

export type HubIcon =
  | "briefcase"
  | "calendar"
  | "catalog"
  | "culture"
  | "disc"
  | "film"
  | "game"
  | "headphones"
  | "marketing"
  | "mic"
  | "network"
  | "palette"
  | "radio"
  | "rights"
  | "shop"
  | "shield"
  | "sports"
  | "tasks"
  | "users"
  | "wallet";

export interface HubDefinition {
  slug: string;
  label: string;
  group: "Core" | "Pipeline" | "Creative" | "Network" | "Legacy";
  eyebrow: string;
  description: string;
  roles: AppRole[];
  icon: HubIcon;
  workflows: string[];
}

export const hubDefinitions: HubDefinition[] = [
  {
    slug: "admin",
    label: "Admin Hub",
    group: "Core",
    eyebrow: "Company control",
    description:
      "User approvals, role governance, hub builder tools, audit review, and system safety.",
    roles: ["owner", "admin"],
    icon: "shield",
    workflows: [
      "Review users, roles, and access changes",
      "Test permissions before publishing updates",
      "Audit AI assistant usage and critical actions",
    ],
  },
  {
    slug: "artist",
    label: "Artist Hub",
    group: "Core",
    eyebrow: "Artist portal",
    description:
      "Artist-first dashboard for releases, schedule, contracts, tasks, and team communication.",
    roles: ["owner", "admin", "artist", "manager", "sub_label_manager"],
    icon: "users",
    workflows: [
      "Track artist-facing release readiness",
      "Share upcoming events and deadlines",
      "Keep private artist data scoped to approved users",
    ],
  },
  {
    slug: "management",
    label: "Management Hub",
    group: "Core",
    eyebrow: "Artist operations",
    description:
      "Weekly planning, artist schedules, release routing, and handoffs between departments.",
    roles: ["owner", "admin", "manager", "sub_label_manager"],
    icon: "calendar",
    workflows: [
      "Plan artist priorities and availability",
      "Submit releases and coordinate approvals",
      "Track blockers across creative, rights, and distro",
    ],
  },
  {
    slug: "bookings",
    label: "Booking Hub",
    group: "Core",
    eyebrow: "Sessions & shoots",
    description:
      "Studio sessions, video shoots, photoshoots, crew assignments, budget holds, and schedule approvals.",
    roles: ["owner", "admin", "artist", "manager", "marketing", "creative", "production"],
    icon: "calendar",
    workflows: [
      "Request studio time, video shoots, and photoshoots",
      "Confirm locations, crew, deliverables, and budgets",
      "Keep confirmed bookings visible for schedule planning",
    ],
  },
  {
    slug: "release-ops",
    label: "Release Hub",
    group: "Pipeline",
    eyebrow: "Release execution",
    description:
      "Metadata readiness, assets, delivery timelines, and launch-quality checks.",
    roles: ["owner", "admin", "manager", "distribution", "release_ops"],
    icon: "disc",
    workflows: [
      "Audit metadata and file completeness",
      "Coordinate release handoffs across teams",
      "Escalate missing assets before launch",
    ],
  },
  {
    slug: "distribution",
    label: "Distribution Hub",
    group: "Pipeline",
    eyebrow: "DSP delivery",
    description:
      "Delivery, returns, metadata review, and launch readiness across DSPs.",
    roles: ["owner", "admin", "manager", "distribution", "release_ops"],
    icon: "radio",
    workflows: [
      "Review release delivery and returns",
      "Track metadata status and live dates",
      "Resolve delivery blockers quickly",
    ],
  },
  {
    slug: "mrla",
    label: "Rights & Licensing Hub",
    group: "Pipeline",
    eyebrow: "Music rights",
    description:
      "Clearance, splits, publishing, registrations, licensing, and rights blockers.",
    roles: ["owner", "admin", "manager", "rights_admin", "release_ops"],
    icon: "rights",
    workflows: [
      "Review release submissions for rights issues",
      "Confirm splits, ownership, and registrations",
      "Clear blockers before distribution delivery",
    ],
  },
  {
    slug: "rights",
    label: "Contract Hub",
    group: "Pipeline",
    eyebrow: "Documents",
    description:
      "Contracts, signatures, counterparties, renewal dates, and private file access.",
    roles: ["owner", "admin", "manager", "rights_admin", "finance"],
    icon: "catalog",
    workflows: [
      "Store executed agreements in a private vault",
      "Track expirations, signatures, and counterparties",
      "Connect contract files back to artists and releases",
    ],
  },
  {
    slug: "finance",
    label: "Finance Hub",
    group: "Pipeline",
    eyebrow: "Money movement",
    description:
      "Royalties, payouts, revenue, budgets, and business reporting for the label.",
    roles: ["owner", "admin", "finance", "manager", "rights_admin"],
    icon: "wallet",
    workflows: [
      "Review royalty projections and cash flow",
      "Reconcile revenue against releases and contracts",
      "Keep reporting ready for leadership",
    ],
  },
  {
    slug: "tasks",
    label: "Task Hub",
    group: "Pipeline",
    eyebrow: "Cross-hub work",
    description:
      "Unified task routing, due dates, blockers, and completion tracking across the workspace.",
    roles: ["owner", "admin", "artist", "manager", "distribution", "rights_admin", "release_ops", "finance", "marketing", "creative", "production", "ar", "catalog"],
    icon: "tasks",
    workflows: [
      "Route work to the right owner",
      "Track blockers and due dates in one queue",
      "Keep every hub accountable with clear completion states",
    ],
  },
  {
    slug: "ar",
    label: "A&R Hub",
    group: "Creative",
    eyebrow: "Discovery",
    description:
      "Talent scouting, evaluations, market notes, and roster recommendations.",
    roles: ["owner", "admin", "ar"],
    icon: "headphones",
    workflows: [
      "Score new artists consistently",
      "Document research and market fit",
      "Submit recommendations to management and HR",
    ],
  },
  {
    slug: "merch",
    label: "Merch Hub",
    group: "Creative",
    eyebrow: "Merchandise",
    description:
      "Merch drops, sizing, inventory, storefront readiness, and fulfillment handoffs.",
    roles: ["owner", "admin", "manager", "marketing", "creative", "production", "finance"],
    icon: "shop",
    workflows: [
      "Plan clothing drops, bundles, and music sales offers",
      "Track inventory, sizes, variants, and fulfillment",
      "Connect storefront launches to sales campaigns and reporting",
    ],
  },
  {
    slug: "media",
    label: "Media Hub",
    group: "Creative",
    eyebrow: "Content studio",
    description:
      "Artwork, video, photos, social cutdowns, approvals, and delivery quality control.",
    roles: ["owner", "admin", "manager", "marketing", "creative", "production"],
    icon: "film",
    workflows: [
      "Review creative briefs and assets",
      "Track edit revisions and approvals",
      "Package final deliverables for every channel",
    ],
  },
  {
    slug: "marketing",
    label: "Marketing Hub",
    group: "Creative",
    eyebrow: "Audience growth",
    description:
      "Campaign planning, content calendars, ads, partnerships, and performance analysis.",
    roles: ["owner", "admin", "marketing", "manager"],
    icon: "marketing",
    workflows: [
      "Plan campaigns around release milestones",
      "Track performance and audience growth",
      "Feed learnings back into creative and media",
    ],
  },
  {
    slug: "creative",
    label: "Creative Hub",
    group: "Creative",
    eyebrow: "Asset production",
    description:
      "Briefs, revisions, approvals, exports, and the quality bar for branded assets.",
    roles: ["owner", "admin", "creative", "production", "marketing"],
    icon: "palette",
    workflows: [
      "Turn briefs into clear deliverables",
      "Manage revisions and approvals in one place",
      "Keep brand and quality standards consistent",
    ],
  },
  {
    slug: "production",
    label: "Production Hub",
    group: "Creative",
    eyebrow: "Execution",
    description:
      "Crew scheduling, shoots, editing queues, and delivery tracking for media output.",
    roles: ["owner", "admin", "production", "creative", "marketing"],
    icon: "mic",
    workflows: [
      "Assign crew and manage call times",
      "Track shoot-day and post-production progress",
      "Keep deliverables moving without gaps",
    ],
  },
  {
    slug: "catalog",
    label: "Catalog Hub",
    group: "Creative",
    eyebrow: "Library",
    description:
      "Masters, metadata, split sheets, documents, and asset organization for the label.",
    roles: ["owner", "admin", "catalog", "manager", "release_ops", "rights_admin"],
    icon: "catalog",
    workflows: [
      "Organize final files and identifiers",
      "Attach metadata and split docs to releases",
      "Audit missing assets before launch",
    ],
  },
  {
    slug: "culture",
    label: "C2R Culture Hub",
    group: "Network",
    eyebrow: "Culture umbrella",
    description:
      "Shared command center for District Rotation, Movies, and Podcast operations.",
    roles: ["owner", "admin", "culture"],
    icon: "culture",
    workflows: [
      "Set cross-vertical priorities",
      "Coordinate production and marketing handoffs",
      "Review audience growth and revenue opportunities",
    ],
  },
  {
    slug: "network",
    label: "C2R Network Hub",
    group: "Network",
    eyebrow: "Network umbrella",
    description:
      "Oversight for sports, gaming, and comedy programming, talent, sponsors, and distribution.",
    roles: ["owner", "admin", "network"],
    icon: "network",
    workflows: [
      "Review programming calendars",
      "Coordinate talent and sponsor needs",
      "Track network-wide production and distribution",
    ],
  },
  {
    slug: "sports",
    label: "C2R Sports Hub",
    group: "Network",
    eyebrow: "Sports",
    description:
      "Team calendars, broadcasts, athletes, sponsors, and postgame content.",
    roles: ["owner", "admin", "network", "sports"],
    icon: "sports",
    workflows: [
      "Maintain team coverage calendars",
      "Prepare broadcast crews and sponsor deliverables",
      "Package highlights and recap content",
    ],
  },
  {
    slug: "gaming",
    label: "C2R Gaming Hub",
    group: "Network",
    eyebrow: "Gaming",
    description:
      "Streams, overlays, tournaments, community activity, and clips.",
    roles: ["owner", "admin", "network", "gaming"],
    icon: "game",
    workflows: [
      "Plan streams and run of show",
      "Coordinate tournaments and community coverage",
      "Package clips and sponsor updates",
    ],
  },
  {
    slug: "comedy",
    label: "C2R Comedy Hub",
    group: "Network",
    eyebrow: "Comedy",
    description:
      "Talent booking, venues, events, sponsors, and clip distribution.",
    roles: ["owner", "admin", "network", "comedy"],
    icon: "mic",
    workflows: [
      "Track booking and venue needs",
      "Coordinate event production",
      "Report ticket and content performance",
    ],
  },
  {
    slug: "hr",
    label: "HR Hub",
    group: "Legacy",
    eyebrow: "People operations",
    description:
      "Onboarding, role assignments, team availability, and account approvals.",
    roles: ["owner", "admin", "hr"],
    icon: "users",
    workflows: [
      "Review onboarding and account requests",
      "Route work to department owners",
      "Track roster coverage and availability",
    ],
  },
  {
    slug: "sub-labels",
    label: "Sub-Labels Hub",
    group: "Legacy",
    eyebrow: "Imprint operations",
    description:
      "Sub-label rosters, release pipelines, budgets, and reporting.",
    roles: ["owner", "admin", "sub_label_manager"],
    icon: "briefcase",
    workflows: [
      "Maintain imprint roster and ownership",
      "Track release and project pipelines",
      "Prepare monthly operating reports",
    ],
  },
];

export const hubGroups = ["Core", "Pipeline", "Creative", "Network", "Legacy"] as const;

export function getHub(slug: string) {
  return hubDefinitions.find((hub) => hub.slug === slug);
}

export function canAccessHub(
  role: AppRole,
  hub: HubDefinition,
  permissions?: RolePermissionRecord | null,
) {
  if (permissions) {
    return role === "owner" || role === "admin" || permissions.allowed_hubs.includes(hub.slug);
  }
  return canAccessHubSlug(role, hub.slug);
}
