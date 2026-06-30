"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccess, requireAdmin } from "@/lib/access";
import { hasSupabaseAdminKey } from "@/lib/supabase/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { roleLabels, type AppRole, type BookingStatus, type BookingType, type DistributionStatus, type HubConfiguration, type RightsStatus, type RolePermissionRecord } from "@/lib/types";
import { canAccessHub, getHub } from "@/lib/hubs";

const clean = (value: FormDataEntryValue | null) =>
  String(value || "").trim() || null;

const parseBoolean = (value: FormDataEntryValue | null) =>
  value === "true" || value === "on" || value === "1";

async function writeAuditLog(
  access: Awaited<ReturnType<typeof requireAccess>>,
  payload: {
    action: string;
    resourceType: string;
    resourceId?: string | null;
    hubKey?: string | null;
    details?: Record<string, unknown>;
  },
) {
  if (access.demo) return;
  const supabase = await createClient();
  await supabase.from("audit_logs").insert({
    actor_id: access.userId,
    action: payload.action,
    resource_type: payload.resourceType,
    resource_id: payload.resourceId || null,
    hub_key: payload.hubKey || null,
    details: payload.details || {},
  });
}

function listFromField(value: FormDataEntryValue | null) {
  return String(value || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseJsonField<T>(value: FormDataEntryValue | null, fallback: T): T {
  const raw = String(value || "").trim();
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const bookingTypes = ["studio_session", "video_shoot", "photoshoot"] as const;
const bookingStatuses = ["requested", "reviewing", "confirmed", "scheduled", "completed", "cancelled"] as const;
const bookingManagerRoles: AppRole[] = ["owner", "admin", "manager", "marketing", "creative", "production"];

function safeReturnTo(value: FormDataEntryValue | null, fallback = "/dashboard/bookings") {
  const path = String(value || fallback);
  return path.startsWith("/") ? path : fallback;
}

function withMessage(path: string, key: "error" | "notice", message: string) {
  const hashIndex = path.indexOf("#");
  const base = hashIndex >= 0 ? path.slice(0, hashIndex) : path;
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : "";
  const separator = base.includes("?") ? "&" : "?";
  return `${base}${separator}${key}=${encodeURIComponent(message)}${hash}`;
}

function parseMoney(value: FormDataEntryValue | null) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function canManageBookings(role: AppRole) {
  return bookingManagerRoles.includes(role);
}

function rolePermissionFromForm(formData: FormData): RolePermissionRecord {
  const role = String(formData.get("role") || "artist") as AppRole;
  return {
    role,
    label: String(formData.get("label") || roleLabels[role]),
    description: String(formData.get("description") || ""),
    allowed_hubs: listFromField(formData.get("allowedHubs")),
    can_manage_users: parseBoolean(formData.get("canManageUsers")),
    can_manage_roles: parseBoolean(formData.get("canManageRoles")),
    can_manage_artist_access: parseBoolean(formData.get("canManageArtistAccess")),
    can_edit_hub_builder: parseBoolean(formData.get("canEditHubBuilder")),
    can_use_ai_assistant: parseBoolean(formData.get("canUseAiAssistant")),
    can_view_audit_logs: parseBoolean(formData.get("canViewAuditLogs")),
    can_view_private_artist_data: parseBoolean(formData.get("canViewPrivateArtistData")),
  };
}

function hubConfigurationFromForm(formData: FormData): HubConfiguration {
  const hubKey = String(formData.get("hubKey") || "artist");
  return {
    hub_key: hubKey,
    label: String(formData.get("label") || hubKey),
    description: String(formData.get("description") || ""),
    table_columns: listFromField(formData.get("tableColumns")),
    form_fields: parseJsonField(formData.get("formFieldsJson"), []),
    filters: parseJsonField(formData.get("filtersJson"), []),
  };
}

function buildRightsReviewDescription(formData: FormData) {
  const items = [
    ["Release date", clean(formData.get("releaseDate")) || "TBD"],
    ["UPC", clean(formData.get("upc")) || "Pending"],
    ["ISRC", clean(formData.get("isrc")) || "Pending"],
    ["Songwriters", clean(formData.get("songwriter")) || "Not entered"],
    ["Producers", clean(formData.get("producer")) || "Not entered"],
    ["Splits", clean(formData.get("splits")) || "Not entered"],
  ];

  return [
    "Manager release submission is ready for Music Rights & Licensing review.",
    ...items.map(([label, value]) => `${label}: ${value}`),
    "Confirm clearance, split accuracy, publishing setup, PRO/MLC/SoundExchange registration, and licensing blockers.",
  ].join("\n");
}

export async function createArtistAction(formData: FormData) {
  const access = await requireAdmin();
  if (access.demo) redirect("/dashboard/artists?notice=Preview artist created");
  const name = clean(formData.get("name"));
  if (!name) redirect("/dashboard/artists?error=Artist name is required");

  const supabase = await createClient();
  const { error } = await supabase.from("artists").insert({
    name,
    legal_name: clean(formData.get("legalName")),
    genre: clean(formData.get("genre")),
    stage: clean(formData.get("stage")) || "development",
    bio: clean(formData.get("bio")),
    created_by: access.userId,
  });
  if (error) redirect(`/dashboard/artists?error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "created artist",
    resourceType: "artists",
    resourceId: name,
    hubKey: "management",
    details: { genre: clean(formData.get("genre")), stage: clean(formData.get("stage")) || "development" },
  });
  revalidatePath("/dashboard");
  redirect("/dashboard/artists?notice=Artist added");
}

export async function createReleaseAction(formData: FormData) {
  const access = await requireAccess();
  if (access.demo) redirect("/dashboard/releases?notice=Preview release submitted");
  const artistId = String(formData.get("artistId") || "");
  const title = clean(formData.get("title"));
  if (!artistId || !title) {
    redirect("/dashboard/releases/new?error=Artist and title are required");
  }

  const releaseId = crypto.randomUUID();
  const supabase = await createClient();
  const cover = formData.get("coverArt");
  let coverArtPath: string | null = null;

  if (cover instanceof File && cover.size > 0) {
    if (cover.size > 10 * 1024 * 1024) {
      redirect("/dashboard/releases/new?error=Cover art must be under 10 MB");
    }
    const extension = cover.name.split(".").pop()?.toLowerCase() || "jpg";
    coverArtPath = `${artistId}/${releaseId}/cover.${extension.replace(/[^a-z0-9]/g, "")}`;
    const { error: uploadError } = await supabase.storage
      .from("cover-art")
      .upload(coverArtPath, cover, { contentType: cover.type, upsert: false });
    if (uploadError) {
      redirect(`/dashboard/releases/new?error=${encodeURIComponent(uploadError.message)}`);
    }
  }

  const streams = Math.max(0, Number(formData.get("estimatedStreams") || 0));
  const rate = Math.max(0, Number(formData.get("royaltyRate") || 0.004));
  const { error } = await supabase.from("releases").insert({
    id: releaseId,
    artist_id: artistId,
    title,
    release_type: clean(formData.get("releaseType")) || "single",
    release_date: clean(formData.get("releaseDate")),
    status: "submitted",
    distribution_status: "not_started",
    rights_status: "needs_review",
    upc: clean(formData.get("upc")),
    isrc: clean(formData.get("isrc")),
    songwriter: clean(formData.get("songwriter")),
    producer: clean(formData.get("producer")),
    splits: clean(formData.get("splits")),
    cover_art_path: coverArtPath,
    submitted_by: access.userId,
    estimated_streams: streams,
    royalty_rate: rate,
    estimated_royalty: streams * rate,
    notes: clean(formData.get("notes")),
  });

  if (error) {
    if (coverArtPath) await supabase.storage.from("cover-art").remove([coverArtPath]);
    redirect(`/dashboard/releases/new?error=${encodeURIComponent(error.message)}`);
  }

  const { error: handoffError } = await supabase.from("hub_tasks").insert({
    hub_key: "mrla",
    title: `MRLA clearance review: ${title}`,
    description: buildRightsReviewDescription(formData),
    artist_id: artistId,
    release_id: releaseId,
    assigned_to: null,
    created_by: access.userId,
    priority: "high",
    status: "todo",
    due_date: clean(formData.get("releaseDate")),
  });
  if (handoffError) {
    redirect(`/dashboard/releases/${releaseId}?error=${encodeURIComponent(`Release saved, but MRLA handoff failed: ${handoffError.message}`)}`);
  }

  await writeAuditLog(access, {
    action: "submitted release",
    resourceType: "releases",
    resourceId: releaseId,
    hubKey: "release-ops",
    details: { artist_id: artistId, title },
  });
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/hubs/mrla");
  redirect(`/dashboard/releases/${releaseId}?notice=Release submitted`);
}

export async function updateReleaseWorkflowAction(formData: FormData) {
  const access = await requireAccess();
  const id = String(formData.get("releaseId") || "");
  if (!id) return;
  if (access.demo) redirect(`/dashboard/releases/${id}?notice=Preview status updated`);

  const payload: {
    rights_status?: RightsStatus;
    distribution_status?: DistributionStatus;
    status?: string;
  } = {};
  if (["owner", "admin", "rights_admin"].includes(access.profile.role)) {
    payload.rights_status = String(formData.get("rightsStatus")) as RightsStatus;
  }
  if (["owner", "admin", "distribution"].includes(access.profile.role)) {
    payload.distribution_status = String(
      formData.get("distributionStatus"),
    ) as DistributionStatus;
  }
  const releaseStatus = clean(formData.get("status"));
  if (releaseStatus && ["owner", "admin", "manager"].includes(access.profile.role)) {
    payload.status = releaseStatus;
  }

  const supabase = await createClient();
  const { error } = await supabase.from("releases").update(payload).eq("id", id);
  if (error) redirect(`/dashboard/releases/${id}?error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "updated release workflow",
    resourceType: "releases",
    resourceId: id,
    hubKey: "release-ops",
    details: payload,
  });
  revalidatePath("/dashboard");
  redirect(`/dashboard/releases/${id}?notice=Workflow updated`);
}

export async function createRoyaltyEstimateAction(formData: FormData) {
  const access = await requireAccess();
  if (access.demo) redirect("/dashboard/royalties?notice=Preview estimate saved");
  const releaseId = String(formData.get("releaseId") || "");
  const streams = Math.max(0, Number(formData.get("streams") || 0));
  const rate = Math.max(0, Number(formData.get("rate") || 0));
  const platform = clean(formData.get("platform"));
  if (!releaseId || !platform || !streams || !rate) {
    redirect("/dashboard/royalties?error=Complete the release, platform, streams, and rate");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("royalty_estimates").insert({
    release_id: releaseId,
    platform,
    streams,
    rate_per_stream: rate,
    period_start: clean(formData.get("periodStart")),
    period_end: clean(formData.get("periodEnd")),
    created_by: access.userId,
  });
  if (error) redirect(`/dashboard/royalties?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/dashboard/royalties");
  redirect("/dashboard/royalties?notice=Royalty estimate saved");
}

export async function inviteTeamMemberAction(formData: FormData) {
  const access = await requireAdmin();
  if (access.demo) redirect("/dashboard/team?notice=Preview invitation created");
  if (!hasSupabaseAdminKey()) {
    redirect("/dashboard/team?error=SUPABASE_SECRET_KEY is not configured");
  }

  const email = String(formData.get("email") || "").trim().toLowerCase();
  const fullName = String(formData.get("fullName") || "").trim();
  const role = String(formData.get("role") || "artist") as AppRole;
  const artistId = clean(formData.get("artistId"));
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName, requested_role: role },
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/callback`,
  });
  if (error || !data.user) {
    redirect(`/dashboard/team?error=${encodeURIComponent(error?.message || "Invite failed")}`);
  }

  const { error: profileError } = await admin.from("profiles").upsert({
    id: data.user.id,
    email,
    full_name: fullName,
    role,
    approved: true,
  });
  if (profileError) {
    redirect(`/dashboard/team?error=${encodeURIComponent(profileError.message)}`);
  }

  if (artistId) {
    await admin.from("artist_memberships").upsert({
      artist_id: artistId,
      user_id: data.user.id,
      assigned_by: access.userId,
    });
  }
  await writeAuditLog(access, {
    action: "invited team member",
    resourceType: "profiles",
    resourceId: data.user.id,
    hubKey: "admin",
    details: { role, artist_id: artistId || null },
  });
  revalidatePath("/dashboard/team");
  redirect("/dashboard/team?notice=Invitation sent");
}

export async function setTeamApprovalAction(formData: FormData) {
  const access = await requireAdmin();
  if (access.demo) redirect("/dashboard/team?notice=Preview approval updated");
  const userId = String(formData.get("userId") || "");
  const approved = String(formData.get("approved")) === "true";
  const selectedRole = String(formData.get("role") || "") as AppRole;
  const artistId = clean(formData.get("artistId"));
  if (!userId || userId === access.userId) redirect("/dashboard/team?error=That account cannot be changed here");
  const updatePayload: { approved: boolean; role?: AppRole } = { approved };
  if (approved && selectedRole in roleLabels) updatePayload.role = selectedRole;

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(updatePayload).eq("id", userId);
  if (error) redirect(`/dashboard/team?error=${encodeURIComponent(error.message)}`);

  if (approved) {
    const { error: clearError } = await supabase.from("artist_memberships").delete().eq("user_id", userId);
    if (clearError) redirect(`/dashboard/team?error=${encodeURIComponent(clearError.message)}`);
    if (artistId) {
      const { error: membershipError } = await supabase.from("artist_memberships").insert({
        artist_id: artistId,
        user_id: userId,
        assigned_by: access.userId,
      });
      if (membershipError) redirect(`/dashboard/team?error=${encodeURIComponent(membershipError.message)}`);
    }
  }

  await writeAuditLog(access, {
    action: approved ? "approved user" : "suspended user",
    resourceType: "profiles",
    resourceId: userId,
    hubKey: "admin",
    details: { role: selectedRole, artist_id: artistId || null, approved },
  });
  revalidatePath("/dashboard/team");
  redirect(`/dashboard/team?notice=Account ${approved ? "approved" : "suspended"}`);
}

export async function sendDirectMessageAction(formData: FormData) {
  const access = await requireAccess();
  const recipientId = String(formData.get("recipientId") || "");
  const body = clean(formData.get("body"));
  const messageRoute = recipientId ? `/dashboard/messages?with=${recipientId}` : "/dashboard/messages";
  if (!recipientId || !body) {
    redirect(`${messageRoute}${recipientId ? "&" : "?"}error=Choose a recipient and write a message`);
  }
  if (recipientId === access.userId) {
    redirect("/dashboard/messages?error=Choose another team member");
  }
  if (access.demo) {
    redirect(`${messageRoute}&notice=Preview message sent`);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("direct_messages").insert({
    sender_id: access.userId,
    recipient_id: recipientId,
    body,
  });
  if (error) redirect(`${messageRoute}&error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "sent direct message",
    resourceType: "direct_messages",
    resourceId: recipientId,
    hubKey: "admin",
    details: { preview: body.slice(0, 80) },
  });
  revalidatePath("/dashboard/messages");
  redirect(`${messageRoute}&notice=Message sent`);
}

export async function markConversationReadAction(formData: FormData) {
  const access = await requireAccess();
  const partnerId = String(formData.get("partnerId") || "");
  if (!partnerId) redirect("/dashboard/messages?error=Choose a conversation first");
  if (access.demo) redirect(`/dashboard/messages?with=${partnerId}&notice=Preview conversation updated`);

  const supabase = await createClient();
  const { error } = await supabase
    .from("direct_messages")
    .update({ read_at: new Date().toISOString() })
    .eq("sender_id", partnerId)
    .eq("recipient_id", access.userId)
    .is("read_at", null);
  if (error) redirect(`/dashboard/messages?with=${partnerId}&error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "marked conversation read",
    resourceType: "direct_messages",
    resourceId: partnerId,
    hubKey: "admin",
    details: {},
  });
  revalidatePath("/dashboard/messages");
  redirect(`/dashboard/messages?with=${partnerId}&notice=Conversation updated`);
}

export async function createBookingAction(formData: FormData) {
  const access = await requireAccess();
  const returnTo = safeReturnTo(formData.get("returnTo"));
  const hub = getHub("bookings");
  if (!hub || !canAccessHub(access.profile.role, hub, access.permissions)) {
    redirect(withMessage(returnTo, "error", "This account cannot create booking requests"));
  }

  const artistId = String(formData.get("artistId") || "");
  const title = clean(formData.get("title"));
  const bookingType = String(formData.get("bookingType") || "studio_session") as BookingType;
  if (!artistId || !title) {
    redirect(withMessage(returnTo, "error", "Artist and booking title are required"));
  }
  if (!bookingTypes.includes(bookingType)) {
    redirect(withMessage(returnTo, "error", "Choose a valid booking type"));
  }
  if (access.demo) redirect(withMessage(returnTo, "notice", "Preview booking request created"));

  const supabase = await createClient();
  const { error } = await supabase.from("bookings").insert({
    artist_id: artistId,
    requested_by: access.userId,
    booking_type: bookingType,
    title,
    status: "requested",
    preferred_date: clean(formData.get("preferredDate")),
    starts_at: clean(formData.get("startsAt")),
    ends_at: clean(formData.get("endsAt")),
    location: clean(formData.get("location")),
    budget: parseMoney(formData.get("budget")),
    deliverables: clean(formData.get("deliverables")),
    creative_brief: clean(formData.get("creativeBrief")),
    equipment: clean(formData.get("equipment")),
  });
  if (error) redirect(withMessage(returnTo, "error", error.message));

  await writeAuditLog(access, {
    action: "created booking request",
    resourceType: "bookings",
    resourceId: title,
    hubKey: "bookings",
    details: { artist_id: artistId, booking_type: bookingType, preferred_date: clean(formData.get("preferredDate")) || null },
  });
  revalidatePath("/dashboard/bookings");
  revalidatePath("/artist");
  redirect(withMessage(returnTo, "notice", "Booking request created"));
}

export async function updateBookingAction(formData: FormData) {
  const access = await requireAccess();
  if (!canManageBookings(access.profile.role)) redirect("/dashboard/bookings?error=This account cannot update bookings");
  const bookingId = String(formData.get("bookingId") || "");
  const status = String(formData.get("status") || "reviewing") as BookingStatus;
  if (!bookingId || !bookingStatuses.includes(status)) redirect("/dashboard/bookings?error=Choose a valid booking and status");
  if (access.demo) redirect("/dashboard/bookings?notice=Preview booking updated");

  const supabase = await createClient();
  const payload = {
    status,
    assigned_to: clean(formData.get("assignedTo")),
    starts_at: clean(formData.get("startsAt")),
    ends_at: clean(formData.get("endsAt")),
    location: clean(formData.get("location")),
    budget: parseMoney(formData.get("budget")),
    crew_notes: clean(formData.get("crewNotes")),
    internal_notes: clean(formData.get("internalNotes")),
  };
  const { error } = await supabase.from("bookings").update(payload).eq("id", bookingId);
  if (error) redirect(`/dashboard/bookings?error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "updated booking",
    resourceType: "bookings",
    resourceId: bookingId,
    hubKey: "bookings",
    details: payload,
  });
  revalidatePath("/dashboard/bookings");
  revalidatePath("/artist");
  redirect("/dashboard/bookings?notice=Booking updated");
}

export async function deleteBookingAction(formData: FormData) {
  const access = await requireAccess();
  if (!["owner", "admin"].includes(access.profile.role)) redirect("/dashboard/bookings?error=Only admins can delete bookings");
  const bookingId = String(formData.get("bookingId") || "");
  if (!bookingId) redirect("/dashboard/bookings?error=Choose a booking to delete");
  if (access.demo) redirect("/dashboard/bookings?notice=Preview booking deleted");

  const supabase = await createClient();
  const { error } = await supabase.from("bookings").delete().eq("id", bookingId);
  if (error) redirect(`/dashboard/bookings?error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "deleted booking",
    resourceType: "bookings",
    resourceId: bookingId,
    hubKey: "bookings",
    details: {},
  });
  revalidatePath("/dashboard/bookings");
  revalidatePath("/artist");
  redirect("/dashboard/bookings?notice=Booking deleted");
}

export async function createHubTaskAction(formData: FormData) {
  const access = await requireAccess();
  const hubKey = String(formData.get("hubKey") || "");
  const hub = getHub(hubKey);
  if (!hub || !canAccessHub(access.profile.role, hub, access.permissions)) redirect("/dashboard");
  if (access.demo) redirect(`/dashboard/hubs/${hubKey}?notice=Preview task created`);
  const title = clean(formData.get("title"));
  if (!title) redirect(`/dashboard/hubs/${hubKey}?error=Task title is required`);

  const supabase = await createClient();
  const { error } = await supabase.from("hub_tasks").insert({
    hub_key: hubKey,
    title,
    description: clean(formData.get("description")),
    artist_id: clean(formData.get("artistId")),
    release_id: clean(formData.get("releaseId")),
    assigned_to: clean(formData.get("assignedTo")),
    created_by: access.userId,
    priority: clean(formData.get("priority")) || "normal",
    status: "todo",
    due_date: clean(formData.get("dueDate")),
  });
  if (error) redirect(`/dashboard/hubs/${hubKey}?error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "created hub task",
    resourceType: "hub_tasks",
    resourceId: title,
    hubKey,
    details: {
      artist_id: clean(formData.get("artistId")) || null,
      release_id: clean(formData.get("releaseId")) || null,
      priority: clean(formData.get("priority")) || "normal",
    },
  });
  revalidatePath(`/dashboard/hubs/${hubKey}`);
  redirect(`/dashboard/hubs/${hubKey}?notice=Task added`);
}

export async function updateHubTaskStatusAction(formData: FormData) {
  const access = await requireAccess();
  const hubKey = String(formData.get("hubKey") || "");
  const taskId = String(formData.get("taskId") || "");
  const status = String(formData.get("status") || "todo");
  const hub = getHub(hubKey);
  if (!hub || !canAccessHub(access.profile.role, hub, access.permissions)) redirect("/dashboard");
  if (access.demo) redirect(`/dashboard/hubs/${hubKey}?notice=Preview task updated`);
  const supabase = await createClient();
  const { error } = await supabase.from("hub_tasks").update({ status }).eq("id", taskId);
  if (error) redirect(`/dashboard/hubs/${hubKey}?error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "updated hub task",
    resourceType: "hub_tasks",
    resourceId: taskId,
    hubKey,
    details: { status },
  });
  revalidatePath(`/dashboard/hubs/${hubKey}`);
  redirect(`/dashboard/hubs/${hubKey}?notice=Task updated`);
}

export async function deleteHubTaskAction(formData: FormData) {
  const access = await requireAccess();
  const hubKey = String(formData.get("hubKey") || "");
  const taskId = String(formData.get("taskId") || "");
  const hub = getHub(hubKey);
  if (!hub || !canAccessHub(access.profile.role, hub, access.permissions)) redirect("/dashboard");
  if (access.demo) redirect(`/dashboard/hubs/${hubKey}?notice=Preview task removed`);
  const supabase = await createClient();
  const { error } = await supabase.from("hub_tasks").delete().eq("id", taskId).eq("hub_key", hubKey);
  if (error) redirect(`/dashboard/hubs/${hubKey}?error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "deleted hub task",
    resourceType: "hub_tasks",
    resourceId: taskId,
    hubKey,
    details: {},
  });
  revalidatePath(`/dashboard/hubs/${hubKey}`);
  redirect(`/dashboard/hubs/${hubKey}?notice=Task removed`);
}

export async function createArtistCalendarEventAction(formData: FormData) {
  const access = await requireAccess();
  const artistId = String(formData.get("artistId") || "");
  const month = String(formData.get("month") || "");
  const title = clean(formData.get("title"));
  const startsAt = clean(formData.get("startsAt"));
  if (!artistId || !title || !startsAt) redirect(`/dashboard/artists/${artistId}/calendar?month=${month}&error=Title and start time are required`);
  if (access.demo) redirect(`/dashboard/artists/${artistId}/calendar?month=${month}&notice=Preview event added`);
  const supabase = await createClient();
  const { error } = await supabase.from("artist_calendar_events").insert({
    artist_id: artistId,
    title,
    event_type: clean(formData.get("eventType")) || "availability",
    starts_at: startsAt,
    ends_at: clean(formData.get("endsAt")),
    location: clean(formData.get("location")),
    notes: clean(formData.get("notes")),
    created_by: access.userId,
  });
  if (error) redirect(`/dashboard/artists/${artistId}/calendar?month=${month}&error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "created calendar event",
    resourceType: "artist_calendar_events",
    resourceId: title,
    hubKey: "artist",
    details: { artist_id: artistId, event_type: clean(formData.get("eventType")) || "availability" },
  });
  revalidatePath(`/dashboard/artists/${artistId}/calendar`);
  redirect(`/dashboard/artists/${artistId}/calendar?month=${month}&notice=Calendar event added`);
}

export async function deleteArtistCalendarEventAction(formData: FormData) {
  const access = await requireAccess();
  const artistId = String(formData.get("artistId") || "");
  const eventId = String(formData.get("eventId") || "");
  const month = String(formData.get("month") || "");
  if (access.demo) redirect(`/dashboard/artists/${artistId}/calendar?month=${month}&notice=Preview event removed`);
  const supabase = await createClient();
  const { error } = await supabase.from("artist_calendar_events").delete().eq("id", eventId).eq("artist_id", artistId);
  if (error) redirect(`/dashboard/artists/${artistId}/calendar?month=${month}&error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "deleted calendar event",
    resourceType: "artist_calendar_events",
    resourceId: eventId,
    hubKey: "artist",
    details: { artist_id: artistId },
  });
  revalidatePath(`/dashboard/artists/${artistId}/calendar`);
  redirect(`/dashboard/artists/${artistId}/calendar?month=${month}&notice=Calendar event removed`);
}

export async function saveArtistContactInfoAction(formData: FormData) {
  const access = await requireAccess();
  const artistId = String(formData.get("artistId") || "");
  if (!artistId) redirect("/dashboard/artists?error=Artist is required");
  if (access.demo) redirect(`/dashboard/artists/${artistId}/contact?notice=Preview contact information saved`);
  const supabase = await createClient();
  const { error } = await supabase.from("artist_contact_info").upsert({
    artist_id: artistId,
    artist_email: clean(formData.get("artistEmail")),
    artist_phone: clean(formData.get("artistPhone")),
    manager_name: clean(formData.get("managerName")),
    manager_email: clean(formData.get("managerEmail")),
    manager_phone: clean(formData.get("managerPhone")),
    emergency_contact: clean(formData.get("emergencyContact")),
    mailing_address: clean(formData.get("mailingAddress")),
    preferred_contact: clean(formData.get("preferredContact")),
    instagram: clean(formData.get("instagram")),
    tiktok: clean(formData.get("tiktok")),
    website: clean(formData.get("website")),
    updated_by: access.userId,
  });
  if (error) redirect(`/dashboard/artists/${artistId}/contact?error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "updated artist contact info",
    resourceType: "artist_contact_info",
    resourceId: artistId,
    hubKey: "artist",
    details: { preferred_contact: clean(formData.get("preferredContact")) || null },
  });
  revalidatePath(`/dashboard/artists/${artistId}/contact`);
  redirect(`/dashboard/artists/${artistId}/contact?notice=Contact information saved`);
}

export async function createArtistContractAction(formData: FormData) {
  const access = await requireAccess();
  const artistId = String(formData.get("artistId") || "");
  const title = clean(formData.get("title"));
  const file = formData.get("contractFile");
  if (!artistId || !title || !(file instanceof File) || !file.size) redirect(`/dashboard/artists/${artistId}/contracts?error=Title and contract file are required`);
  if (file.size > 20 * 1024 * 1024) redirect(`/dashboard/artists/${artistId}/contracts?error=Contract file must be under 20 MB`);
  if (access.demo) redirect(`/dashboard/artists/${artistId}/contracts?notice=Preview contract uploaded`);
  const contractId = crypto.randomUUID();
  const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
  const filePath = `${artistId}/${contractId}/${safeName}`;
  const supabase = await createClient();
  const { error: uploadError } = await supabase.storage.from("artist-contracts").upload(filePath, file, { contentType: file.type, upsert: false });
  if (uploadError) redirect(`/dashboard/artists/${artistId}/contracts?error=${encodeURIComponent(uploadError.message)}`);
  const { error } = await supabase.from("artist_contracts").insert({
    id: contractId,
    artist_id: artistId,
    title,
    contract_type: clean(formData.get("contractType")) || "other",
    status: clean(formData.get("status")) || "draft",
    counterparty: clean(formData.get("counterparty")),
    effective_date: clean(formData.get("effectiveDate")),
    expiration_date: clean(formData.get("expirationDate")),
    file_path: filePath,
    notes: clean(formData.get("notes")),
    uploaded_by: access.userId,
  });
  if (error) {
    await supabase.storage.from("artist-contracts").remove([filePath]);
    redirect(`/dashboard/artists/${artistId}/contracts?error=${encodeURIComponent(error.message)}`);
  }
  await writeAuditLog(access, {
    action: "uploaded contract",
    resourceType: "artist_contracts",
    resourceId: contractId,
    hubKey: "rights",
    details: { artist_id: artistId, title, contract_type: clean(formData.get("contractType")) || "other" },
  });
  revalidatePath(`/dashboard/artists/${artistId}/contracts`);
  redirect(`/dashboard/artists/${artistId}/contracts?notice=Contract uploaded`);
}

export async function deleteArtistContractAction(formData: FormData) {
  const access = await requireAccess();
  const artistId = String(formData.get("artistId") || "");
  const contractId = String(formData.get("contractId") || "");
  if (access.demo) redirect(`/dashboard/artists/${artistId}/contracts?notice=Preview contract removed`);
  const supabase = await createClient();
  const { data: contract, error: readError } = await supabase.from("artist_contracts").select("file_path").eq("id", contractId).eq("artist_id", artistId).maybeSingle();
  if (readError || !contract) redirect(`/dashboard/artists/${artistId}/contracts?error=Contract not found`);
  if (contract.file_path) await supabase.storage.from("artist-contracts").remove([contract.file_path]);
  const { error } = await supabase.from("artist_contracts").delete().eq("id", contractId).eq("artist_id", artistId);
  if (error) redirect(`/dashboard/artists/${artistId}/contracts?error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "deleted contract",
    resourceType: "artist_contracts",
    resourceId: contractId,
    hubKey: "rights",
    details: { artist_id: artistId },
  });
  revalidatePath(`/dashboard/artists/${artistId}/contracts`);
  redirect(`/dashboard/artists/${artistId}/contracts?notice=Contract removed`);
}

export async function saveRolePermissionsAction(formData: FormData) {
  const access = await requireAdmin();
  if (access.demo) redirect("/dashboard/team?notice=Preview role permissions saved");
  const permission = rolePermissionFromForm(formData);
  const supabase = await createClient();
  const { error } = await supabase.from("role_permissions").upsert({
    ...permission,
    updated_by: access.userId,
  });
  if (error) redirect(`/dashboard/team?error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "updated role permissions",
    resourceType: "role_permissions",
    resourceId: permission.role,
    hubKey: "admin",
    details: {
      allowed_hubs: permission.allowed_hubs,
      can_manage_users: permission.can_manage_users,
      can_manage_roles: permission.can_manage_roles,
    },
  });
  revalidatePath("/dashboard/team");
  redirect("/dashboard/team?notice=Role permissions updated");
}

export async function saveHubConfigurationAction(formData: FormData) {
  const access = await requireAdmin();
  if (access.demo) redirect("/dashboard/team?notice=Preview hub configuration saved");
  const configuration = hubConfigurationFromForm(formData);
  const supabase = await createClient();
  const { error } = await supabase.from("hub_configurations").upsert({
    ...configuration,
    updated_by: access.userId,
  });
  if (error) redirect(`/dashboard/team?error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "saved hub configuration",
    resourceType: "hub_configurations",
    resourceId: configuration.hub_key,
    hubKey: "admin",
    details: {
      table_columns: configuration.table_columns,
      form_fields: configuration.form_fields.length,
      filters: configuration.filters.length,
    },
  });
  revalidatePath("/dashboard/team");
  redirect("/dashboard/team?notice=Hub configuration updated");
}

export async function saveAiAssistantLogAction(formData: FormData) {
  const access = await requireAccess();
  if (access.demo) redirect("/dashboard/team/course-creator?notice=Preview assistant log saved");
  const prompt = clean(formData.get("prompt"));
  const responseSummary = clean(formData.get("responseSummary"));
  const mode = String(formData.get("mode") || "workflow") as "content" | "debug" | "workflow" | "forms" | "metadata" | "copy";
  const requiresConfirmation = parseBoolean(formData.get("requiresConfirmation"));
  const status = String(formData.get("status") || (requiresConfirmation ? "draft" : "suggested")) as "draft" | "suggested" | "confirmed" | "applied" | "rejected";
  if (!prompt || !responseSummary) redirect("/dashboard/team/course-creator?error=Prompt and response summary are required");
  const supabase = await createClient();
  const { error } = await supabase.from("ai_assistant_logs").insert({
    requester_id: access.userId,
    prompt,
    response_summary: responseSummary,
    mode,
    requires_confirmation: requiresConfirmation,
    status,
    confirmed_by: status === "applied" || status === "confirmed" ? access.userId : null,
    confirmed_at: status === "applied" || status === "confirmed" ? new Date().toISOString() : null,
  });
  if (error) redirect(`/dashboard/team/course-creator?error=${encodeURIComponent(error.message)}`);
  await writeAuditLog(access, {
    action: "saved AI assistant log",
    resourceType: "ai_assistant_logs",
    resourceId: prompt.slice(0, 64),
    hubKey: "admin",
    details: { mode, requires_confirmation: requiresConfirmation, status },
  });
  revalidatePath("/dashboard/team/course-creator");
  revalidatePath("/dashboard/team");
  redirect("/dashboard/team/course-creator?notice=Assistant log saved");
}
