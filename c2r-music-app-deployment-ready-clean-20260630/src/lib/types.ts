export type AppRole =
  | "owner"
  | "admin"
  | "hr"
  | "artist"
  | "manager"
  | "sub_label_manager"
  | "rights_admin"
  | "distribution"
  | "ar"
  | "release_ops"
  | "marketing"
  | "creative"
  | "production"
  | "finance"
  | "catalog"
  | "culture"
  | "network"
  | "sports"
  | "gaming"
  | "comedy";

export type ReleaseStatus =
  | "draft"
  | "submitted"
  | "rights_review"
  | "ready"
  | "scheduled"
  | "live"
  | "archived";

export type DistributionStatus =
  | "not_started"
  | "metadata_review"
  | "ready"
  | "delivered"
  | "live"
  | "returned"
  | "blocked";

export type RightsStatus =
  | "needs_review"
  | "in_review"
  | "cleared"
  | "registered"
  | "blocked";

export type BookingType = "studio_session" | "video_shoot" | "photoshoot";

export type BookingStatus =
  | "requested"
  | "reviewing"
  | "confirmed"
  | "scheduled"
  | "completed"
  | "cancelled";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
  approved: boolean;
  avatar_url?: string | null;
  created_at?: string;
  artist_memberships?: Array<{
    artist_id: string;
    artists?: Pick<Artist, "id" | "name"> | null;
  }>;
}

export interface Artist {
  id: string;
  name: string;
  legal_name?: string | null;
  genre?: string | null;
  stage: "development" | "active" | "paused";
  bio?: string | null;
  profile_image_path?: string | null;
  profile_image_url?: string | null;
  created_at: string;
}

export interface Release {
  id: string;
  artist_id: string;
  title: string;
  release_type: "single" | "ep" | "album" | "deluxe";
  release_date?: string | null;
  status: ReleaseStatus;
  distribution_status: DistributionStatus;
  rights_status: RightsStatus;
  upc?: string | null;
  isrc?: string | null;
  songwriter?: string | null;
  producer?: string | null;
  splits?: string | null;
  cover_art_path?: string | null;
  cover_art_url?: string | null;
  submitted_by?: string | null;
  estimated_streams: number;
  royalty_rate: number;
  estimated_royalty: number;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  artists?: Pick<Artist, "id" | "name"> | null;
}

export interface RoyaltyEstimate {
  id: string;
  release_id: string;
  platform: string;
  streams: number;
  rate_per_stream: number;
  gross_estimate: number;
  period_start?: string | null;
  period_end?: string | null;
  created_at: string;
  releases?: Pick<Release, "id" | "title" | "artist_id"> & {
    artists?: Pick<Artist, "id" | "name"> | null;
  };
}

export interface AccessContext {
  userId: string;
  profile: Profile;
  demo: boolean;
  permissions?: RolePermissionRecord;
}

export interface HubTask {
  id: string;
  hub_key: string;
  title: string;
  description?: string | null;
  artist_id?: string | null;
  release_id?: string | null;
  assigned_to?: string | null;
  created_by: string;
  priority: "low" | "normal" | "high" | "critical";
  status: "todo" | "in_progress" | "waiting" | "done";
  due_date?: string | null;
  created_at: string;
  updated_at: string;
  artists?: Pick<Artist, "id" | "name"> | null;
  profiles?: Pick<Profile, "id" | "full_name"> | null;
  releases?: Pick<Release, "id" | "title" | "rights_status" | "distribution_status" | "status" | "release_date"> | null;
}

export interface ArtistCalendarEvent {
  id: string;
  artist_id: string;
  title: string;
  event_type: "availability" | "session" | "release" | "content" | "meeting" | "travel" | "deadline" | "unavailable";
  starts_at: string;
  ends_at?: string | null;
  location?: string | null;
  notes?: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ArtistContactInfo {
  artist_id: string;
  artist_email?: string | null;
  artist_phone?: string | null;
  manager_name?: string | null;
  manager_email?: string | null;
  manager_phone?: string | null;
  emergency_contact?: string | null;
  mailing_address?: string | null;
  preferred_contact?: string | null;
  instagram?: string | null;
  tiktok?: string | null;
  website?: string | null;
  updated_by: string;
  updated_at: string;
}

export interface ArtistContract {
  id: string;
  artist_id: string;
  title: string;
  contract_type: "artist_agreement" | "distribution" | "management" | "producer" | "license" | "nda" | "other";
  status: "draft" | "review" | "sent" | "signed" | "expired" | "terminated";
  counterparty?: string | null;
  effective_date?: string | null;
  expiration_date?: string | null;
  file_path: string;
  file_url?: string | null;
  notes?: string | null;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  artist_id: string;
  requested_by: string;
  assigned_to?: string | null;
  calendar_event_id?: string | null;
  booking_type: BookingType;
  title: string;
  status: BookingStatus;
  preferred_date?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  location?: string | null;
  budget?: number | null;
  deliverables?: string | null;
  creative_brief?: string | null;
  equipment?: string | null;
  crew_notes?: string | null;
  internal_notes?: string | null;
  created_at: string;
  updated_at: string;
  artists?: Pick<Artist, "id" | "name"> | null;
  requester?: Pick<Profile, "id" | "full_name"> | null;
  assignee?: Pick<Profile, "id" | "full_name"> | null;
}

export type MessageParticipant = Pick<
  Profile,
  "id" | "email" | "full_name" | "role" | "approved" | "avatar_url"
>;

export interface DirectMessage {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  read_at?: string | null;
  created_at: string;
  sender?: MessageParticipant | null;
  recipient?: MessageParticipant | null;
}

export interface MessageThread {
  participant: MessageParticipant;
  last_message: DirectMessage;
  unread_count: number;
}

export interface RolePermissionRecord {
  role: AppRole;
  label: string;
  description: string;
  allowed_hubs: string[];
  can_manage_users: boolean;
  can_manage_roles: boolean;
  can_manage_artist_access: boolean;
  can_edit_hub_builder: boolean;
  can_use_ai_assistant: boolean;
  can_view_audit_logs: boolean;
  can_view_private_artist_data: boolean;
  updated_at?: string;
}

export interface HubConfigurationField {
  key: string;
  label: string;
  helper?: string;
  type: "text" | "textarea" | "select" | "date" | "number" | "toggle";
  roles?: AppRole[];
}

export interface HubConfiguration {
  hub_key: string;
  label: string;
  description: string;
  table_columns: string[];
  form_fields: HubConfigurationField[];
  filters: Array<{ key: string; label: string; options: string[] }>;
  updated_at?: string;
}

export interface AuditLogEntry {
  id: string;
  actor_id: string;
  actor_name?: string | null;
  action: string;
  resource_type: string;
  resource_id?: string | null;
  hub_key?: string | null;
  details?: Record<string, unknown> | null;
  created_at: string;
}

export interface AiAssistantLog {
  id: string;
  requester_id: string;
  requester?: Pick<Profile, "id" | "full_name"> | null;
  prompt: string;
  response_summary: string;
  mode: "content" | "debug" | "workflow" | "forms" | "metadata" | "copy";
  requires_confirmation: boolean;
  status: "draft" | "suggested" | "confirmed" | "applied" | "rejected";
  confirmed_by?: string | null;
  confirmed_by_profile?: Pick<Profile, "id" | "full_name"> | null;
  confirmed_at?: string | null;
  created_at: string;
}

export interface PermissionPreviewResult {
  label: string;
  allowed: boolean;
  reason: string;
}

export const roleLabels: Record<AppRole, string> = {
  owner: "Owner",
  admin: "Admin",
  hr: "Human Resources",
  artist: "Artist",
  manager: "Artist Manager",
  sub_label_manager: "Sub Label Manager",
  rights_admin: "Music Rights & Licensing",
  distribution: "Distribution",
  ar: "A&R",
  release_ops: "Release Operations",
  marketing: "Marketing",
  creative: "Creative",
  production: "Production",
  finance: "Finance",
  catalog: "Catalog Administration",
  culture: "C2R Culture",
  network: "C2R Network",
  sports: "C2R Sports Network",
  gaming: "C2R Gaming Network",
  comedy: "C2R Comedy Network",
};

export const statusLabel = (value: string) =>
  value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
