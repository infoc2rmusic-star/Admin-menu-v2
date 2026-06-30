import Link from "next/link";
import { CalendarDays, CalendarPlus, ContactRound, FileSignature, Plus, UserRound } from "lucide-react";
import { createArtistAction } from "@/app/actions/data";
import { FormSubmit } from "@/components/form-submit";
import { MessageBanner } from "@/components/message-banner";
import { EmptyState, PageHeader, StatusBadge } from "@/components/page-ui";
import { isAdminRole, requireAccess } from "@/lib/access";
import { getArtists } from "@/lib/data";

export const metadata = { title: "Artists" };

export default async function ArtistsPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const [access, artists, params] = await Promise.all([requireAccess(), getArtists(), searchParams]);
  const canCreate = isAdminRole(access.profile.role);
  return (
    <>
      <PageHeader eyebrow="Roster" title="Artists" description="Each team member sees only artists assigned through Supabase access policies." />
      <MessageBanner error={params.error} notice={params.notice} />
      {canCreate ? <details className="create-panel"><summary><Plus size={17} />Add artist</summary><form className="form-grid" action={createArtistAction}><label>Artist name<small>Primary stage or professional name.</small><input name="name" required /></label><label>Legal name<small>Used for agreements and rights administration.</small><input name="legalName" /></label><label>Genre<small>Primary sound or market category.</small><input name="genre" /></label><label>Roster stage<small>Current relationship with C2R.</small><select name="stage"><option value="development">Development</option><option value="active">Active</option><option value="paused">Paused</option></select></label><label className="full">Bio / operating notes<small>Short context visible to assigned team members.</small><textarea name="bio" rows={3} /></label><div className="full form-actions"><FormSubmit>Add artist</FormSubmit></div></form></details> : null}
      {artists.length ? <div className="artist-grid">{artists.map((artist) => <article className="artist-card" key={artist.id}><div className="artist-avatar">{artist.profile_image_url ? <img src={artist.profile_image_url} alt="" /> : <UserRound size={24} />}</div><div><h2>{artist.name}</h2><p>{artist.genre || "Genre not set"}</p></div><StatusBadge value={artist.stage} /><p className="artist-bio">{artist.bio || "No roster notes yet."}</p><div className="artist-card-actions"><Link className="button compact" href="/dashboard/bookings"><CalendarPlus size={15} />Bookings</Link><Link className="button compact" href={`/dashboard/artists/${artist.id}/calendar`}><CalendarDays size={15} />Calendar</Link><Link className="button compact" href={`/dashboard/artists/${artist.id}/contracts`}><FileSignature size={15} />Contracts</Link><Link className="button compact" href={`/dashboard/artists/${artist.id}/contact`}><ContactRound size={15} />Contact</Link></div></article>)}</div> : <EmptyState>No artists are assigned to this account.</EmptyState>}
    </>
  );
}
