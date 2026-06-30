import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { notFound } from "next/navigation";
import { createArtistCalendarEventAction } from "@/app/actions/data";
import { ArtistTabs } from "@/components/artist-tabs";
import { DeleteCalendarEvent } from "@/components/delete-calendar-event";
import { FormSubmit } from "@/components/form-submit";
import { MessageBanner } from "@/components/message-banner";
import { Metric, PageHeader } from "@/components/page-ui";
import { getArtist, getArtistCalendarEvents } from "@/lib/data";
import { statusLabel, type ArtistCalendarEvent } from "@/lib/types";

function monthKey(date: Date) { return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`; }
function shiftMonth(value: string, amount: number) { const [year, month] = value.split("-").map(Number); return monthKey(new Date(Date.UTC(year, month - 1 + amount, 1))); }
function timeLabel(value: string) { return new Date(value).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); }

export default async function ArtistCalendarPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ month?: string; error?: string; notice?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const selectedMonth = /^\d{4}-\d{2}$/.test(query.month || "") ? query.month! : monthKey(new Date());
  const [artist, events] = await Promise.all([getArtist(id), getArtistCalendarEvents(id, selectedMonth)]);
  if (!artist) notFound();
  const [year, month] = selectedMonth.split("-").map(Number);
  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const dayCount = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const leadingDays = firstDay.getUTCDay();
  const monthTitle = firstDay.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const eventsByDay = new Map<number, ArtistCalendarEvent[]>();
  events.forEach((event) => { const day = new Date(event.starts_at).getUTCDate(); eventsByDay.set(day, [...(eventsByDay.get(day) || []), event]); });
  const cells: Array<number | null> = [...Array.from({ length: leadingDays }, () => null), ...Array.from({ length: dayCount }, (_, index) => index + 1)];
  while (cells.length % 7) cells.push(null);
  return (
    <>
      <Link className="back-link" href="/dashboard/artists"><ArrowLeft size={16} />Back to artists</Link>
      <PageHeader eyebrow="Artist calendar" title={`${artist.name} availability`} description="Monthly sessions, releases, content, meetings, travel, deadlines, and team-visible availability." />
      <ArtistTabs artistId={artist.id} />
      <MessageBanner error={query.error} notice={query.notice} />
      <div className="metric-grid hub-metrics"><Metric label="Events this month" value={events.length} note={monthTitle} /><Metric label="Sessions" value={events.filter((event) => event.event_type === "session").length} note="Studio and production" /><Metric label="Content" value={events.filter((event) => event.event_type === "content").length} note="Photo, video, and campaign" /><Metric label="Unavailable" value={events.filter((event) => event.event_type === "unavailable").length} note="Protected schedule holds" /></div>
      <details className="create-panel"><summary><Plus size={17} />Add calendar event</summary><form className="form-grid" action={createArtistCalendarEventAction}><input type="hidden" name="artistId" value={artist.id} /><input type="hidden" name="month" value={selectedMonth} /><label>Event title<small>Clear name visible to the assigned team.</small><input name="title" required /></label><label>Event type<small>Controls how the event appears on the calendar.</small><select name="eventType"><option value="availability">Available</option><option value="session">Session</option><option value="release">Release</option><option value="content">Content</option><option value="meeting">Meeting</option><option value="travel">Travel</option><option value="deadline">Deadline</option><option value="unavailable">Unavailable</option></select></label><label>Starts<small>Date and starting time.</small><input name="startsAt" type="datetime-local" required /></label><label>Ends<small>Optional ending date and time.</small><input name="endsAt" type="datetime-local" /></label><label className="full">Location / link<small>Studio, venue, city, meeting room, or call link.</small><input name="location" /></label><label className="full">Notes<small>Call time, deliverables, contacts, or preparation.</small><textarea name="notes" rows={3} /></label><div className="full form-actions"><FormSubmit>Add to calendar</FormSubmit></div></form></details>
      <section className="section-block artist-calendar-block">
        <div className="calendar-toolbar"><Link className="icon-button" href={`?month=${shiftMonth(selectedMonth, -1)}`} aria-label="Previous month" title="Previous month"><ChevronLeft size={18} /></Link><h2>{monthTitle}</h2><Link className="icon-button" href={`?month=${shiftMonth(selectedMonth, 1)}`} aria-label="Next month" title="Next month"><ChevronRight size={18} /></Link></div>
        <div className="calendar-scroll"><div className="artist-month-grid"><div className="calendar-weekday">Sun</div><div className="calendar-weekday">Mon</div><div className="calendar-weekday">Tue</div><div className="calendar-weekday">Wed</div><div className="calendar-weekday">Thu</div><div className="calendar-weekday">Fri</div><div className="calendar-weekday">Sat</div>{cells.map((day, index) => <div className={`artist-calendar-day${day ? "" : " is-empty"}`} key={`${day || "empty"}-${index}`}>{day ? <><span className="calendar-day-number">{day}</span><div className="calendar-day-events">{(eventsByDay.get(day) || []).slice(0, 3).map((event) => <span className={`artist-event-chip event-${event.event_type}`} title={`${event.title} · ${timeLabel(event.starts_at)}`} key={event.id}>{event.title}</span>)}</div></> : null}</div>)}</div></div>
      </section>
      <section className="section-block"><div className="section-heading"><div><p className="eyebrow">Monthly agenda</p><h2>{monthTitle} details</h2></div></div>{events.length ? <div className="calendar-agenda">{events.map((event) => <article key={event.id}><span className={`agenda-date event-${event.event_type}`}>{new Date(event.starts_at).getUTCDate()}</span><div><strong>{event.title}</strong><p>{statusLabel(event.event_type)} · {timeLabel(event.starts_at)}{event.ends_at ? ` to ${timeLabel(event.ends_at)}` : ""}</p><small>{[event.location, event.notes].filter(Boolean).join(" · ") || "No extra details"}</small></div><DeleteCalendarEvent artistId={artist.id} eventId={event.id} month={selectedMonth} /></article>)}</div> : <div className="empty-state">No events scheduled for {monthTitle}.</div>}</section>
    </>
  );
}
