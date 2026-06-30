import { createReleaseAction } from "@/app/actions/data";
import { FormSubmit } from "@/components/form-submit";
import { MessageBanner } from "@/components/message-banner";
import { EmptyState, PageHeader } from "@/components/page-ui";
import { getArtists } from "@/lib/data";

export const metadata = { title: "Submit release" };

export default async function NewReleasePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [artists, params] = await Promise.all([getArtists(), searchParams]);
  return (
    <>
      <PageHeader eyebrow="Manager submission" title="Submit a release" description="A submission automatically enters the Music Rights & Licensing review and distribution queue." />
      <MessageBanner error={params.error} />
      {!artists.length ? <EmptyState>An admin must assign an artist to your account before you can submit a release.</EmptyState> : <form className="release-form" action={createReleaseAction}>
        <section><div className="section-heading"><div><p className="eyebrow">Core metadata</p><h2>Release identity</h2></div></div><div className="form-grid"><label>Artist<small>Select the artist account that owns this release.</small><select name="artistId" required><option value="">Select artist</option>{artists.map((artist) => <option value={artist.id} key={artist.id}>{artist.name}</option>)}</select></label><label>Release title<small>Use the final consumer-facing title.</small><input name="title" required /></label><label>Format<small>Choose the release configuration.</small><select name="releaseType"><option value="single">Single</option><option value="ep">EP</option><option value="album">Album</option><option value="deluxe">Deluxe</option></select></label><label>Release date<small>Target or confirmed release date.</small><input name="releaseDate" type="date" /></label><label>UPC<small>Leave blank when distribution has not assigned one.</small><input name="upc" inputMode="numeric" /></label><label>ISRC<small>Track-level recording identifier, when available.</small><input name="isrc" /></label></div></section>
        <section><div className="section-heading"><div><p className="eyebrow">Rights intake</p><h2>Ownership and credits</h2></div></div><div className="form-grid"><label>Songwriter(s)<small>List legal names or registered writer names.</small><input name="songwriter" /></label><label>Producer(s)<small>List every producer and co-producer.</small><input name="producer" /></label><label className="full">Splits<small>Enter ownership percentages; totals should equal 100%.</small><textarea name="splits" rows={3} placeholder="Writer A 50%, Writer B 25%, Producer 25%" /></label></div></section>
        <section><div className="section-heading"><div><p className="eyebrow">Delivery assets</p><h2>Artwork and forecast</h2></div></div><div className="form-grid"><label className="full file-drop">Cover artwork<small>JPG, PNG, or WebP up to 10 MB. Stored in a private Supabase bucket.</small><input name="coverArt" type="file" accept="image/jpeg,image/png,image/webp" /></label><label>Estimated streams<small>Planning forecast, not a guaranteed result.</small><input name="estimatedStreams" type="number" min="0" step="1" defaultValue="0" /></label><label>Estimated rate per stream<small>Adjust for the expected platform mix.</small><input name="royaltyRate" type="number" min="0" step="0.0001" defaultValue="0.004" /></label><label className="full">Submission notes<small>Flag samples, features, missing agreements, clean versions, or delivery risks.</small><textarea name="notes" rows={4} /></label></div></section>
        <div className="submit-bar"><span>Submitting sends the release to Rights and Distribution.</span><FormSubmit>Submit release</FormSubmit></div>
      </form>}
    </>
  );
}

