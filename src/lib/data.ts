import {
  demoAiAssistantLogs,
  demoAuditLogs,
  demoArtists,
  demoArtistCalendarEvents,
  demoArtistContacts,
  demoArtistContracts,
  demoBookings,
  demoDirectMessages,
  demoHubTasks,
  demoHubConfigurations,
  demoRolePermissions,
  demoReleases,
  demoRoyalties,
  demoTeam,
} from "@/lib/demo-data";
import { isAdminRole, requireAccess, requireAdmin } from "@/lib/access";
import { defaultRolePermissions } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import type {
  AiAssistantLog,
  Artist,
  ArtistCalendarEvent,
  ArtistContactInfo,
  ArtistContract,
  AuditLogEntry,
  Booking,
  DirectMessage,
  HubTask,
  MessageParticipant,
  MessageThread,
  Profile,
  Release,
  RolePermissionRecord,
  HubConfiguration,
  RoyaltyEstimate,
} from "@/lib/types";

const messageParticipantSelect = "id,email,full_name,role,approved,avatar_url";
const messageDirectorySelect = "id,email,full_name,role,approved,avatar_url,created_at";

function buildMessageThreads(messages: DirectMessage[], userId: string): MessageThread[] {
  const threads = new Map<string, MessageThread>();
  for (const message of messages) {
    const participant =
      message.sender_id === userId ? message.recipient : message.sender;
    if (!participant) continue;

    const unreadIncrement =
      message.recipient_id === userId && !message.read_at ? 1 : 0;
    const current = threads.get(participant.id);

    if (!current) {
      threads.set(participant.id, {
        participant,
        last_message: message,
        unread_count: unreadIncrement,
      });
      continue;
    }

    current.unread_count += unreadIncrement;
  }

  return Array.from(threads.values());
}

function mergePermissionRows(rows: RolePermissionRecord[] | null | undefined) {
  if (!rows?.length) return Object.values(defaultRolePermissions);
  const byRole = new Map(rows.map((row) => [row.role, row]));
  return Object.values(defaultRolePermissions).map((fallback) => byRole.get(fallback.role) || fallback);
}

async function addCoverArtUrls(releases: Release[]) {
  const paths = releases
    .map((release) => release.cover_art_path)
    .filter((path): path is string => Boolean(path));
  if (!paths.length) return releases;

  const supabase = await createClient();
  const { data } = await supabase.storage
    .from("cover-art")
    .createSignedUrls(paths, 60 * 60);
  const urls = new Map(
    (data || []).map((item, index) => [paths[index], item.signedUrl]),
  );

  return releases.map((release) => ({
    ...release,
    cover_art_url: release.cover_art_path
      ? urls.get(release.cover_art_path) || null
      : null,
  }));
}

export async function getArtists(): Promise<Artist[]> {
  const access = await requireAccess();
  if (access.demo) return demoArtists;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("artists")
    .select("*")
    .order("name");
  if (error) throw new Error(error.message);
  return (data || []) as Artist[];
}

export async function getMyArtists(): Promise<Artist[]> {
  const access = await requireAccess();
  if (access.demo) {
    return access.profile.role === "artist" ? [demoArtists[0]] : demoArtists;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("artist_memberships")
    .select("artists(id,name,legal_name,genre,stage,bio,profile_image_path,profile_image_url,created_at)")
    .eq("user_id", access.userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data || [])
    .map((membership) => membership.artists)
    .filter(Boolean)
    .flat()) as Artist[];
}

export async function getArtist(id: string): Promise<Artist | null> {
  const access = await requireAccess();
  if (access.demo) return demoArtists.find((artist) => artist.id === id) || null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("artists").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Artist | null;
}

export async function getArtistCalendarEvents(artistId: string, month: string): Promise<ArtistCalendarEvent[]> {
  const access = await requireAccess();
  const [year, monthNumber] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year, monthNumber - 1, 1)).toISOString();
  const end = new Date(Date.UTC(year, monthNumber, 1)).toISOString();
  if (access.demo) return demoArtistCalendarEvents.filter((event) => event.artist_id === artistId && event.starts_at >= start && event.starts_at < end);
  const supabase = await createClient();
  const { data, error } = await supabase.from("artist_calendar_events").select("*").eq("artist_id", artistId).gte("starts_at", start).lt("starts_at", end).order("starts_at");
  if (error) throw new Error(error.message);
  return (data || []) as ArtistCalendarEvent[];
}

export async function getArtistContactInfo(artistId: string): Promise<ArtistContactInfo | null> {
  const access = await requireAccess();
  if (access.demo) return demoArtistContacts.find((contact) => contact.artist_id === artistId) || null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("artist_contact_info").select("*").eq("artist_id", artistId).maybeSingle();
  if (error) throw new Error(error.message);
  return data as ArtistContactInfo | null;
}

export async function getArtistContracts(artistId: string): Promise<ArtistContract[]> {
  const access = await requireAccess();
  if (access.demo) return demoArtistContracts.filter((contract) => contract.artist_id === artistId);
  const supabase = await createClient();
  const { data, error } = await supabase.from("artist_contracts").select("*").eq("artist_id", artistId).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const contracts = (data || []) as ArtistContract[];
  const paths = contracts.map((contract) => contract.file_path).filter(Boolean);
  if (!paths.length) return contracts;
  const { data: signed } = await supabase.storage.from("artist-contracts").createSignedUrls(paths, 60 * 30);
  const urls = new Map((signed || []).map((item, index) => [paths[index], item.signedUrl]));
  return contracts.map((contract) => ({ ...contract, file_url: urls.get(contract.file_path) || null }));
}

export async function getBookings(): Promise<Booking[]> {
  const access = await requireAccess();
  if (access.demo) {
    return access.profile.role === "artist"
      ? demoBookings.filter((booking) => booking.artist_id === demoArtists[0].id)
      : demoBookings;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select("*,artists(id,name),requester:profiles!bookings_requested_by_fkey(id,full_name),assignee:profiles!bookings_assigned_to_fkey(id,full_name)")
    .order("preferred_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []) as unknown as Booking[];
}

export async function getReleases(): Promise<Release[]> {
  const access = await requireAccess();
  if (access.demo) return demoReleases;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("releases")
    .select("*,artists(id,name)")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return addCoverArtUrls((data || []) as unknown as Release[]);
}

export async function getRelease(id: string): Promise<Release | null> {
  const access = await requireAccess();
  if (access.demo) {
    return demoReleases.find((release) => release.id === id) || null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("releases")
    .select("*,artists(id,name)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const [release] = await addCoverArtUrls([data as unknown as Release]);
  return release;
}

export async function getRoyaltyEstimates(): Promise<RoyaltyEstimate[]> {
  const access = await requireAccess();
  if (access.demo) return demoRoyalties;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("royalty_estimates")
    .select("*,releases(id,title,artist_id,artists(id,name))")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []) as unknown as RoyaltyEstimate[];
}

export async function getRolePermissions(): Promise<RolePermissionRecord[]> {
  const access = await requireAdmin();
  if (access.demo) return demoRolePermissions;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("role_permissions")
    .select("*")
    .order("role");
  if (error) throw new Error(error.message);
  return mergePermissionRows((data || []) as RolePermissionRecord[]);
}

export async function getHubConfigurations(): Promise<HubConfiguration[]> {
  const access = await requireAdmin();
  if (access.demo) return demoHubConfigurations;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("hub_configurations")
    .select("*")
    .order("hub_key");
  if (error) throw new Error(error.message);
  return (data || []) as HubConfiguration[];
}

export async function getAuditLogs(): Promise<AuditLogEntry[]> {
  const access = await requireAdmin();
  if (access.demo) return demoAuditLogs;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_logs")
    .select("*,actor:profiles!audit_logs_actor_id_fkey(id,full_name)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return ((data || []).map((entry) => ({
    ...(entry as unknown as AuditLogEntry),
    actor_name: entry.actor?.full_name || null,
  })) as AuditLogEntry[]);
}

export async function getAiAssistantLogs(): Promise<AiAssistantLog[]> {
  const access = await requireAdmin();
  if (access.demo) return demoAiAssistantLogs;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ai_assistant_logs")
    .select("*,requester:profiles!ai_assistant_logs_requester_id_fkey(id,full_name),confirmed_by_profile:profiles!ai_assistant_logs_confirmed_by_fkey(id,full_name)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data || []) as AiAssistantLog[];
}

export async function getTeam(): Promise<Profile[]> {
  const access = await requireAdmin();
  if (access.demo) return demoTeam;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id,email,full_name,role,approved,avatar_url,created_at,artist_memberships(artist_id,artists(id,name))")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []) as unknown as Profile[];
}

export async function getHubTasks(hubKey: string): Promise<HubTask[]> {
  const access = await requireAccess();
  if (access.demo) return demoHubTasks.filter((task) => task.hub_key === hubKey);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("hub_tasks")
    .select("*,artists(id,name),profiles!hub_tasks_assigned_to_fkey(id,full_name),releases(id,title,rights_status,distribution_status,status,release_date)")
    .eq("hub_key", hubKey)
    .order("status")
    .order("due_date", { ascending: true, nullsFirst: false });
  if (error) throw new Error(error.message);
  return (data || []) as unknown as HubTask[];
}

export async function getMessageDirectory(): Promise<MessageParticipant[]> {
  const access = await requireAccess();
  if (access.demo) {
    return demoTeam.filter((member) => member.approved && member.id !== access.userId);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select(messageDirectorySelect)
    .eq("approved", true)
    .neq("id", access.userId)
    .order("full_name");
  if (error) throw new Error(error.message);
  return (data || []) as MessageParticipant[];
}

export async function getMessageThreads(): Promise<MessageThread[]> {
  const access = await requireAccess();
  if (access.demo) {
    const messages = demoDirectMessages
      .filter((message) => message.sender_id === access.userId || message.recipient_id === access.userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return buildMessageThreads(messages, access.userId);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("direct_messages")
    .select(
      `*,sender:profiles!direct_messages_sender_id_fkey(${messageParticipantSelect}),recipient:profiles!direct_messages_recipient_id_fkey(${messageParticipantSelect})`,
    )
    .or(`sender_id.eq.${access.userId},recipient_id.eq.${access.userId}`)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return buildMessageThreads((data || []) as unknown as DirectMessage[], access.userId);
}

export async function getConversation(otherUserId: string): Promise<DirectMessage[]> {
  const access = await requireAccess();
  if (!otherUserId) return [];

  if (access.demo) {
    return demoDirectMessages
      .filter(
        (message) =>
          (message.sender_id === access.userId && message.recipient_id === otherUserId) ||
          (message.sender_id === otherUserId && message.recipient_id === access.userId),
      )
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("direct_messages")
    .select(
      `*,sender:profiles!direct_messages_sender_id_fkey(${messageParticipantSelect}),recipient:profiles!direct_messages_recipient_id_fkey(${messageParticipantSelect})`,
    )
    .or(
      `and(sender_id.eq.${access.userId},recipient_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},recipient_id.eq.${access.userId})`,
    )
    .order("created_at");
  if (error) throw new Error(error.message);
  return (data || []) as unknown as DirectMessage[];
}

export async function getDashboardData() {
  const access = await requireAccess();
  const [artists, releases, royalties] = await Promise.all([
    getArtists(),
    getReleases(),
    getRoyaltyEstimates(),
  ]);
  const teamCount = isAdminRole(access.profile.role)
    ? (await getTeam()).filter((member) => member.approved).length
    : null;

  return { access, artists, releases, royalties, teamCount };
}
