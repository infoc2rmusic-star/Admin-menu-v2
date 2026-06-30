import Link from "next/link";
import { CalendarPlus, MessageSquare, Plus } from "lucide-react";
import { createBookingAction, saveArtistContactInfoAction, sendDirectMessageAction } from "@/app/actions/data";
import { FormSubmit } from "@/components/form-submit";
import { MessageBanner } from "@/components/message-banner";
import { EmptyState, Metric, PageHeader, StatusBadge } from "@/components/page-ui";
import { requireAccess } from "@/lib/access";
import { getArtistCalendarEvents, getArtistContactInfo, getArtistContracts, getBookings, getMessageDirectory, getMessageThreads, getMyArtists, getReleases } from "@/lib/data";
import { roleLabels, statusLabel } from "@/lib/types";

export const metadata = { title: "Artist Portal" };

function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatDate(value?: string | null) {
  if (!value) return "TBD";
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatOptionalDateTime(value?: string | null) {
  if (!value) return "Not scheduled";
  return formatDateTime(value);
}

function formatBudget(value?: number | null) {
  if (value == null) return "Budget TBD";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

export default async function ArtistHome({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const [access, artists, releases, bookings, threads, directory, params] = await Promise.all([
    requireAccess(),
    getMyArtists(),
    getReleases(),
    getBookings(),
    getMessageThreads(),
    getMessageDirectory(),
    searchParams,
  ]);

  const currentMonth = monthKey();
  const artistSnapshots = await Promise.all(
    artists.map(async (artist) => {
      const [events, contact, contracts] = await Promise.all([
        getArtistCalendarEvents(artist.id, currentMonth),
        getArtistContactInfo(artist.id),
        getArtistContracts(artist.id),
      ]);

      const artistReleases = releases.filter((release) => release.artist_id === artist.id);
      return {
        artist,
        events,
        contact,
        contracts,
        bookings: bookings.filter((booking) => booking.artist_id === artist.id),
        releases: artistReleases,
      };
    }),
  );

  const unreadCount = threads.reduce((sum, thread) => sum + thread.unread_count, 0);
  const upcomingEvents = artistSnapshots.flatMap((snapshot) => snapshot.events).length;
  const activeReleases = artistSnapshots.flatMap((snapshot) => snapshot.releases).filter((release) => !["live", "archived"].includes(release.status)).length;
  const activeBookings = artistSnapshots.flatMap((snapshot) => snapshot.bookings).filter((booking) => !["completed", "cancelled"].includes(booking.status)).length;

  return (
    <>
      <PageHeader
        eyebrow="Artist portal"
        title={`Welcome, ${access.profile.full_name.split(" ")[0]}`}
        description="Your private workspace for releases, schedule, contracts, contacts, and team communication."
        actions={<Link className="button primary" href="#messages"><MessageSquare size={17} />Open messages</Link>}
      />
      <MessageBanner error={params.error} notice={params.notice} />
      <div className="metric-grid compact-metrics">
        <Metric label="Assigned artists" value={artists.length} note="Private access only" />
        <Metric label="Active releases" value={activeReleases} note="Moving toward launch" />
        <Metric label="Booking requests" value={activeBookings} note="Studio, video, and photo" />
        <Metric label="Upcoming events" value={upcomingEvents} note={`This month (${currentMonth})`} />
        <Metric label="Unread messages" value={unreadCount} note="Team replies waiting" />
      </div>

      <section className="section-block" id="overview">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Roster</p>
            <h2>Assigned artist access</h2>
          </div>
          <span className="queue-count">{artists.length} artist{artists.length === 1 ? "" : "s"}</span>
        </div>
        {artistSnapshots.length ? (
          <div className="artist-grid artist-grid-portal">
            {artistSnapshots.map(({ artist, releases: artistReleases, events, contracts, contact, bookings: artistBookings }) => (
              <article className="artist-card artist-card-portal" key={artist.id}>
                <div className="artist-avatar">
                  <span>{artist.name.charAt(0).toUpperCase()}</span>
                </div>
                <div>
                  <h2>{artist.name}</h2>
                  <p>{artist.genre || "Genre not set"}</p>
                </div>
                <StatusBadge value={artist.stage} />
                <p className="artist-bio">{artist.bio || "No artist notes yet."}</p>
                <div className="artist-card-metrics">
                  <span><strong>{artistReleases.length}</strong> releases</span>
                  <span><strong>{artistBookings.length}</strong> bookings</span>
                  <span><strong>{events.length}</strong> events</span>
                  <span><strong>{contracts.length}</strong> contracts</span>
                </div>
                <div className="artist-card-details">
                  <div>
                    <small>Manager</small>
                    <strong>{contact?.manager_name || "Not set"}</strong>
                  </div>
                  <div>
                    <small>Preferred contact</small>
                    <strong>{contact?.preferred_contact || "Not set"}</strong>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState>No artist assignments are linked to this account yet.</EmptyState>
        )}
      </section>

      <section className="section-block" id="releases">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Release view</p>
            <h2>Artist release queue</h2>
          </div>
        </div>
        {artistSnapshots.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Artist</th>
                  <th>Release</th>
                  <th>Date</th>
                  <th>Stage</th>
                  <th>Rights</th>
                  <th>Distribution</th>
                </tr>
              </thead>
              <tbody>
                {artistSnapshots.flatMap(({ artist, releases: artistReleases }) => artistReleases.map((release) => (
                  <tr key={release.id}>
                    <td>{artist.name}</td>
                    <td>
                      <strong>{release.title}</strong>
                      <small className="table-subtext">{statusLabel(release.release_type)}</small>
                    </td>
                    <td>{formatDate(release.release_date)}</td>
                    <td><StatusBadge value={release.status} /></td>
                    <td><StatusBadge value={release.rights_status} /></td>
                    <td><StatusBadge value={release.distribution_status} /></td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState>No releases are visible for this artist yet.</EmptyState>
        )}
      </section>

      <section className="section-block" id="bookings">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Bookings</p>
            <h2>Request studio time or a shoot</h2>
          </div>
          <span className="queue-count">{activeBookings} active</span>
        </div>
        {artistSnapshots.length ? (
          <div className="artist-booking-grid">
            {artistSnapshots.map(({ artist, bookings: artistBookings }) => (
              <article className="artist-booking-card" key={artist.id}>
                <div className="artist-booking-head">
                  <div>
                    <p className="eyebrow">{artist.name}</p>
                    <h3>Booking requests</h3>
                  </div>
                  <StatusBadge value={artistBookings[0]?.status || "requested"} />
                </div>
                <details className="create-panel artist-booking-request">
                  <summary><CalendarPlus size={17} />Request a booking</summary>
                  <form className="form-grid" action={createBookingAction}>
                    <input type="hidden" name="artistId" value={artist.id} />
                    <input type="hidden" name="returnTo" value="/artist" />
                    <label>
                      Booking type
                      <small>Choose the production workflow.</small>
                      <select name="bookingType" defaultValue="studio_session">
                        <option value="studio_session">Studio session</option>
                        <option value="video_shoot">Video shoot</option>
                        <option value="photoshoot">Photoshoot</option>
                      </select>
                    </label>
                    <label>
                      Title
                      <small>Short name for the request.</small>
                      <input name="title" required placeholder="Single cover photoshoot" />
                    </label>
                    <label>
                      Preferred date
                      <small>The first date that works.</small>
                      <input name="preferredDate" type="date" />
                    </label>
                    <label>
                      Preferred start
                      <small>Optional time window.</small>
                      <input name="startsAt" type="datetime-local" />
                    </label>
                    <label>
                      Preferred end
                      <small>Optional end time.</small>
                      <input name="endsAt" type="datetime-local" />
                    </label>
                    <label>
                      Budget
                      <small>Estimated spend if known.</small>
                      <input name="budget" min="0" step="1" type="number" />
                    </label>
                    <label className="full">
                      Location
                      <small>Studio, set, city, or TBD.</small>
                      <input name="location" placeholder="C2R Studio A, Atlanta, or TBD" />
                    </label>
                    <label className="full">
                      Deliverables
                      <small>What should the team deliver?</small>
                      <textarea name="deliverables" rows={3} placeholder="Three edited reels, press photos, vocal session files..." />
                    </label>
                    <label className="full">
                      Creative brief
                      <small>Concept, references, styling, goals, release tie-in, or must-have shots.</small>
                      <textarea name="creativeBrief" rows={4} />
                    </label>
                    <label className="full">
                      Equipment / needs
                      <small>Engineer, photographer, lighting, camera package, props, wardrobe, playback, or accessibility needs.</small>
                      <textarea name="equipment" rows={3} />
                    </label>
                    <div className="full form-actions">
                      <FormSubmit><CalendarPlus size={17} />Send booking request</FormSubmit>
                    </div>
                  </form>
                </details>
                {artistBookings.length ? (
                  <div className="artist-booking-list">
                    {artistBookings.map((booking) => (
                      <div className="artist-booking-row" key={booking.id}>
                        <div>
                          <strong>{booking.title}</strong>
                          <small>{statusLabel(booking.booking_type)} · {formatOptionalDateTime(booking.starts_at)}</small>
                          <p>{booking.deliverables || booking.creative_brief || "Production details are pending."}</p>
                        </div>
                        <div className="artist-booking-meta">
                          <StatusBadge value={booking.status} />
                          <span>{booking.location || "Location TBD"}</span>
                          <span>{formatBudget(booking.budget)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState>No booking requests yet.</EmptyState>
                )}
              </article>
            ))}
          </div>
        ) : (
          <EmptyState>No artist assignments are linked to this account yet.</EmptyState>
        )}
      </section>

      <section className="section-block" id="schedule">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Schedule</p>
            <h2>Calendar and deadlines</h2>
          </div>
        </div>
        {artistSnapshots.length ? (
          <div className="artist-calendar-grid">
            {artistSnapshots.map(({ artist, events }) => (
              <article className="section-block artist-calendar-card" key={artist.id}>
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">{artist.name}</p>
                    <h2>{events.length ? `${events.length} event${events.length === 1 ? "" : "s"}` : "No events"}</h2>
                  </div>
                </div>
                {events.length ? (
                  <div className="timeline-list">
                    {events.map((event) => (
                      <div className="timeline-row" key={event.id}>
                        <StatusBadge value={event.event_type} />
                        <div>
                          <strong>{event.title}</strong>
                          <small>{formatDateTime(event.starts_at)}{event.location ? ` · ${event.location}` : ""}</small>
                          {event.notes ? <p>{event.notes}</p> : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState>No calendar items yet.</EmptyState>
                )}
              </article>
            ))}
          </div>
        ) : (
          <EmptyState>No artists are assigned, so there is no calendar to show.</EmptyState>
        )}
      </section>

      <section className="section-block" id="contracts">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Private files</p>
            <h2>Contracts and agreements</h2>
          </div>
        </div>
        {artistSnapshots.length ? (
          <div className="artist-grid artist-grid-portal">
            {artistSnapshots.map(({ artist, contracts }) => (
              <article className="section-block artist-detail-card" key={artist.id}>
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">{artist.name}</p>
                    <h2>{contracts.length ? `${contracts.length} file${contracts.length === 1 ? "" : "s"}` : "No contracts"}</h2>
                  </div>
                </div>
                {contracts.length ? (
                  <div className="data-list">
                    {contracts.map((contract) => (
                      <div className="data-row" key={contract.id}>
                        <span className="row-icon">#</span>
                        <span className="row-copy">
                          <strong>{contract.title}</strong>
                          <small>{roleLabels[access.profile.role]} · {contract.counterparty || "Counterparty pending"}</small>
                        </span>
                        <StatusBadge value={contract.status} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState>No private agreements are visible yet.</EmptyState>
                )}
              </article>
            ))}
          </div>
        ) : (
          <EmptyState>No artist assignments are linked to this account yet.</EmptyState>
        )}
      </section>

      <section className="section-block" id="contacts">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Contact</p>
            <h2>Artist and manager details</h2>
          </div>
        </div>
        {artistSnapshots.length ? (
          <div className="artist-contact-grid">
            {artistSnapshots.map(({ artist, contact }) => (
              <details className="create-panel" key={artist.id}>
                <summary>{artist.name} contact details</summary>
                <form className="form-grid" action={saveArtistContactInfoAction}>
                  <input type="hidden" name="artistId" value={artist.id} />
                  <label>
                    Artist email
                    <small>Main email address for the artist.</small>
                    <input name="artistEmail" defaultValue={contact?.artist_email || ""} />
                  </label>
                  <label>
                    Artist phone
                    <small>Main phone number for the artist.</small>
                    <input name="artistPhone" defaultValue={contact?.artist_phone || ""} />
                  </label>
                  <label>
                    Manager name
                    <small>Primary manager contact.</small>
                    <input name="managerName" defaultValue={contact?.manager_name || ""} />
                  </label>
                  <label>
                    Manager email
                    <small>Manager email address.</small>
                    <input name="managerEmail" defaultValue={contact?.manager_email || ""} />
                  </label>
                  <label>
                    Manager phone
                    <small>Manager phone number.</small>
                    <input name="managerPhone" defaultValue={contact?.manager_phone || ""} />
                  </label>
                  <label className="full">
                    Preferred contact
                    <small>How the team should reach this artist or manager.</small>
                    <textarea name="preferredContact" rows={3} defaultValue={contact?.preferred_contact || ""} />
                  </label>
                  <label className="full">
                    Social links
                    <small>Instagram, TikTok, and website can live here together.</small>
                    <input name="instagram" defaultValue={contact?.instagram || ""} placeholder="Instagram handle" />
                    <input name="tiktok" defaultValue={contact?.tiktok || ""} placeholder="TikTok handle" />
                    <input name="website" defaultValue={contact?.website || ""} placeholder="Website" />
                  </label>
                  <label className="full">
                    Mailing address
                    <small>Useful for contracts and shipping.</small>
                    <textarea name="mailingAddress" rows={2} defaultValue={contact?.mailing_address || ""} />
                  </label>
                  <label className="full">
                    Emergency contact
                    <small>Optional backup contact for urgent holds.</small>
                    <input name="emergencyContact" defaultValue={contact?.emergency_contact || ""} />
                  </label>
                  <div className="full form-actions">
                    <FormSubmit>Save contact info</FormSubmit>
                  </div>
                </form>
              </details>
            ))}
          </div>
        ) : (
          <EmptyState>No contacts are visible yet.</EmptyState>
        )}
      </section>

      <section className="section-block" id="messages">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Communication</p>
            <h2>Message your approved team</h2>
          </div>
          <span className="queue-count">{threads.length} thread{threads.length === 1 ? "" : "s"}</span>
        </div>
        <div className="messages-layout artist-messages-layout">
          <section className="section-block">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Inbox</p>
                <h2>Recent threads</h2>
              </div>
            </div>
            {threads.length ? (
              <div className="thread-list">
                {threads.map((thread) => (
                  <article className="thread-link thread-static" key={thread.participant.id}>
                    <div className="thread-copy">
                      <strong>{thread.participant.full_name}</strong>
                      <small>{roleLabels[thread.participant.role]}</small>
                      <p>{thread.last_message.body}</p>
                    </div>
                    <div className="thread-meta">
                      <small>{formatDateTime(thread.last_message.created_at)}</small>
                      {thread.unread_count ? <span className="thread-count">{thread.unread_count}</span> : null}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState>No conversations yet.</EmptyState>
            )}
          </section>

          <section className="section-block">
            <div className="section-heading">
              <div>
                <p className="eyebrow">New message</p>
                <h2>Send a direct note</h2>
              </div>
            </div>
            {directory.length ? (
              <form action={sendDirectMessageAction} className="stack-form message-composer">
                <label>
                  Recipient
                  <small>Choose an approved team member.</small>
                  <select name="recipientId" defaultValue={directory[0]?.id || ""} required>
                    {directory.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.full_name} · {roleLabels[member.role]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="full">
                  Message
                  <small>Be clear and specific about the request or blocker.</small>
                  <textarea name="body" rows={5} placeholder="Type your note..." required />
                </label>
                <div className="form-actions">
                  <FormSubmit>
                    <Plus size={17} />
                    Send message
                  </FormSubmit>
                </div>
              </form>
            ) : (
              <EmptyState>No approved team members are available to message yet.</EmptyState>
            )}
          </section>
        </div>
      </section>
    </>
  );
}
