import Link from "next/link";
import { CalendarPlus, Download, Plus, Save, Trash2 } from "lucide-react";
import { redirect } from "next/navigation";
import { createBookingAction, deleteBookingAction, updateBookingAction } from "@/app/actions/data";
import { FormSubmit } from "@/components/form-submit";
import { MessageBanner } from "@/components/message-banner";
import { EmptyState, Metric, PageHeader, StatusBadge } from "@/components/page-ui";
import { requireAccess } from "@/lib/access";
import { getArtists, getBookings, getMessageDirectory } from "@/lib/data";
import { canAccessHub, getHub } from "@/lib/hubs";
import { roleLabels, statusLabel, type Booking, type BookingStatus, type BookingType } from "@/lib/types";

export const metadata = { title: "Bookings" };

const bookingTypeOptions: Array<{ value: BookingType; label: string }> = [
  { value: "studio_session", label: "Studio session" },
  { value: "video_shoot", label: "Video shoot" },
  { value: "photoshoot", label: "Photoshoot" },
];

const bookingStatusOptions: BookingStatus[] = ["requested", "reviewing", "confirmed", "scheduled", "completed", "cancelled"];
const bookingManagerRoles = ["owner", "admin", "manager", "marketing", "creative", "production"];

function formatDate(value?: string | null) {
  if (!value) return "TBD";
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(value?: string | null) {
  if (!value) return "Not scheduled";
  return new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function datetimeInputValue(value?: string | null) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 16);
}

function formatBudget(value?: number | null) {
  if (value == null) return "Budget TBD";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

function matchesBooking(booking: Booking, query: { q?: string; type?: string; status?: string }) {
  const haystack = [
    booking.title,
    booking.artists?.name,
    booking.location,
    booking.deliverables,
    booking.creative_brief,
    booking.equipment,
  ].join(" ").toLowerCase();
  const q = (query.q || "").trim().toLowerCase();
  return (!q || haystack.includes(q))
    && (!query.type || query.type === "all" || booking.booking_type === query.type)
    && (!query.status || query.status === "all" || booking.status === query.status);
}

function BookingCreateForm({ artists }: { artists: Array<{ id: string; name: string }> }) {
  return (
    <details className="create-panel">
      <summary><Plus size={17} />New booking request</summary>
      <form className="form-grid booking-request-form" action={createBookingAction}>
        <input type="hidden" name="returnTo" value="/dashboard/bookings" />
        <label>
          Artist
          <small>Bookings stay scoped to artist access policies.</small>
          <select name="artistId" required>
            <option value="">Choose artist</option>
            {artists.map((artist) => <option key={artist.id} value={artist.id}>{artist.name}</option>)}
          </select>
        </label>
        <label>
          Booking type
          <small>Route the request to the right production workflow.</small>
          <select name="bookingType" defaultValue="studio_session">
            {bookingTypeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label>
          Title
          <small>Short working name for the session or shoot.</small>
          <input name="title" required placeholder="Album cover photoshoot" />
        </label>
        <label>
          Preferred date
          <small>The first date the artist or team wants.</small>
          <input name="preferredDate" type="date" />
        </label>
        <label>
          Starts
          <small>Optional confirmed or requested start time.</small>
          <input name="startsAt" type="datetime-local" />
        </label>
        <label>
          Ends
          <small>Optional end time for the booking hold.</small>
          <input name="endsAt" type="datetime-local" />
        </label>
        <label>
          Location
          <small>Studio, set, city, address, or TBD.</small>
          <input name="location" placeholder="C2R Studio A" />
        </label>
        <label>
          Budget
          <small>Estimated production spend if known.</small>
          <input name="budget" min="0" step="1" type="number" />
        </label>
        <label className="full">
          Deliverables
          <small>What should exist after the session or shoot.</small>
          <textarea name="deliverables" rows={3} placeholder="Final selects, vertical cutdowns, BTS clips..." />
        </label>
        <label className="full">
          Creative brief
          <small>Concept, references, release tie-in, styling, and required shots.</small>
          <textarea name="creativeBrief" rows={4} />
        </label>
        <label className="full">
          Equipment / needs
          <small>Engineer, photographer, lighting, camera package, playback, props, wardrobe, or special needs.</small>
          <textarea name="equipment" rows={3} />
        </label>
        <div className="full form-actions">
          <FormSubmit><CalendarPlus size={17} />Create booking</FormSubmit>
        </div>
      </form>
    </details>
  );
}

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string; q?: string; type?: string; status?: string }>;
}) {
  const [access, artists, bookings, directory, params] = await Promise.all([
    requireAccess(),
    getArtists(),
    getBookings(),
    getMessageDirectory(),
    searchParams,
  ]);
  const hub = getHub("bookings");
  if (!hub || !canAccessHub(access.profile.role, hub, access.permissions)) redirect("/dashboard");

  const canManage = bookingManagerRoles.includes(access.profile.role);
  const assignees = [access.profile, ...directory].filter((member, index, list) => list.findIndex((item) => item.id === member.id) === index);
  const filteredBookings = bookings.filter((booking) => matchesBooking(booking, params));
  const upcoming = bookings.filter((booking) => ["confirmed", "scheduled"].includes(booking.status)).length;
  const requested = bookings.filter((booking) => booking.status === "requested").length;
  const productionVolume = bookings.filter((booking) => booking.booking_type !== "studio_session").length;
  const exportParams = new URLSearchParams();
  if (params.q) exportParams.set("q", params.q);
  if (params.type) exportParams.set("type", params.type);
  if (params.status) exportParams.set("status", params.status);
  const exportHref = `/dashboard/bookings/export${exportParams.toString() ? `?${exportParams.toString()}` : ""}`;

  return (
    <>
      <PageHeader
        eyebrow="Production booking"
        title="Studio sessions and shoots"
        description="Book studio sessions, video shoots, and photoshoots with artist-scoped visibility, status control, budget notes, and production handoffs."
        actions={<Link className="button" href={exportHref}><Download size={17} />Export CSV</Link>}
      />
      <MessageBanner error={params.error} notice={params.notice} />
      <div className="metric-grid compact-metrics">
        <Metric label="Total bookings" value={bookings.length} note="Visible to this account" />
        <Metric label="Requested" value={requested} note="Needs team review" />
        <Metric label="Confirmed / scheduled" value={upcoming} note="Ready for production" />
        <Metric label="Shoots" value={productionVolume} note="Video and photo work" />
      </div>

      {artists.length ? <BookingCreateForm artists={artists} /> : <EmptyState>No artists are available for booking requests.</EmptyState>}

      <section className="section-block">
        <div className="section-heading booking-filter-heading">
          <div>
            <p className="eyebrow">Booking desk</p>
            <h2>Search and filter</h2>
          </div>
          <span className="queue-count">{filteredBookings.length} shown</span>
        </div>
        <form className="form-grid booking-filters" action="/dashboard/bookings">
          <label>
            Search
            <input name="q" defaultValue={params.q || ""} placeholder="Artist, location, deliverable..." />
          </label>
          <label>
            Type
            <select name="type" defaultValue={params.type || "all"}>
              <option value="all">All types</option>
              {bookingTypeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <label>
            Status
            <select name="status" defaultValue={params.status || "all"}>
              <option value="all">All statuses</option>
              {bookingStatusOptions.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
            </select>
          </label>
          <div className="form-actions booking-filter-actions">
            <button className="button" type="submit">Apply filters</button>
            <Link className="button" href="/dashboard/bookings">Clear</Link>
          </div>
        </form>
      </section>

      {filteredBookings.length ? (
        <div className="booking-grid">
          {filteredBookings.map((booking) => (
            <article className="booking-card" key={booking.id}>
              <div className="booking-card-header">
                <div>
                  <span className="booking-type">{statusLabel(booking.booking_type)}</span>
                  <h2>{booking.title}</h2>
                </div>
                <StatusBadge value={booking.status} />
              </div>
              <div className="booking-meta-grid">
                <div><small>Artist</small><strong>{booking.artists?.name || "Artist hidden"}</strong></div>
                <div><small>Preferred</small><strong>{formatDate(booking.preferred_date)}</strong></div>
                <div><small>Scheduled</small><strong>{formatDateTime(booking.starts_at)}</strong></div>
                <div><small>Budget</small><strong>{formatBudget(booking.budget)}</strong></div>
              </div>
              <p className="booking-brief">{booking.creative_brief || booking.deliverables || "No creative brief has been added yet."}</p>
              <div className="booking-detail-list">
                <span>Location: <strong>{booking.location || "TBD"}</strong></span>
                <span>Requested by: <strong>{booking.requester?.full_name || "Unknown"}</strong></span>
                <span>Assigned to: <strong>{booking.assignee?.full_name || "Unassigned"}</strong></span>
              </div>
              {canManage ? (
                <form className="form-grid booking-update-form" action={updateBookingAction}>
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <label>
                    Status
                    <select name="status" defaultValue={booking.status}>
                      {bookingStatusOptions.map((status) => <option value={status} key={status}>{statusLabel(status)}</option>)}
                    </select>
                  </label>
                  <label>
                    Assignee
                    <select name="assignedTo" defaultValue={booking.assigned_to || ""}>
                      <option value="">Unassigned</option>
                      {assignees.map((member) => (
                        <option value={member.id} key={member.id}>{member.full_name} · {roleLabels[member.role]}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Starts
                    <input name="startsAt" type="datetime-local" defaultValue={datetimeInputValue(booking.starts_at)} />
                  </label>
                  <label>
                    Ends
                    <input name="endsAt" type="datetime-local" defaultValue={datetimeInputValue(booking.ends_at)} />
                  </label>
                  <label>
                    Location
                    <input name="location" defaultValue={booking.location || ""} />
                  </label>
                  <label>
                    Budget
                    <input name="budget" min="0" step="1" type="number" defaultValue={booking.budget ?? ""} />
                  </label>
                  <label className="full">
                    Crew notes
                    <textarea name="crewNotes" rows={2} defaultValue={booking.crew_notes || ""} />
                  </label>
                  <label className="full">
                    Internal notes
                    <textarea name="internalNotes" rows={2} defaultValue={booking.internal_notes || ""} />
                  </label>
                  <div className="full booking-card-actions">
                    <FormSubmit><Save size={16} />Save booking</FormSubmit>
                    {["owner", "admin"].includes(access.profile.role) ? (
                      <button className="button danger" form={`delete-booking-${booking.id}`} type="submit"><Trash2 size={16} />Delete</button>
                    ) : null}
                  </div>
                </form>
              ) : null}
              {["owner", "admin"].includes(access.profile.role) ? (
                <form action={deleteBookingAction} id={`delete-booking-${booking.id}`}>
                  <input type="hidden" name="bookingId" value={booking.id} />
                </form>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState>No bookings match the current filters.</EmptyState>
      )}
    </>
  );
}
