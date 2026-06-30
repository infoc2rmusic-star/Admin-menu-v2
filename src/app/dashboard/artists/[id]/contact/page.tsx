import Link from "next/link";
import { ArrowLeft, Mail, MapPin, Phone } from "lucide-react";
import { notFound } from "next/navigation";
import { saveArtistContactInfoAction } from "@/app/actions/data";
import { ArtistTabs } from "@/components/artist-tabs";
import { FormSubmit } from "@/components/form-submit";
import { MessageBanner } from "@/components/message-banner";
import { PageHeader } from "@/components/page-ui";
import { getArtist, getArtistContactInfo } from "@/lib/data";

export default async function ArtistContactPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; notice?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [artist, contact] = await Promise.all([getArtist(id), getArtistContactInfo(id)]);
  if (!artist) notFound();
  return (
    <>
      <Link className="back-link" href="/dashboard/artists"><ArrowLeft size={16} />Back to artists</Link>
      <PageHeader eyebrow="Artist contacts" title={`${artist.name} contact information`} description="Artist, manager, emergency, mailing, and social details shared only with assigned team members." />
      <ArtistTabs artistId={artist.id} />
      <MessageBanner error={query.error} notice={query.notice} />
      <div className="contact-summary"><div><Mail size={18} /><span><small>Artist email</small><strong>{contact?.artist_email || "Not entered"}</strong></span></div><div><Phone size={18} /><span><small>Artist phone</small><strong>{contact?.artist_phone || "Not entered"}</strong></span></div><div><MapPin size={18} /><span><small>Location</small><strong>{contact?.mailing_address || "Not entered"}</strong></span></div></div>
      <section className="section-block"><div className="section-heading"><div><p className="eyebrow">Contact record</p><h2>Team communication details</h2></div></div><form className="form-grid contact-form" action={saveArtistContactInfoAction}><input type="hidden" name="artistId" value={artist.id} /><label>Artist email<small>Primary artist email address.</small><input name="artistEmail" type="email" defaultValue={contact?.artist_email || ""} /></label><label>Artist phone<small>Direct mobile or business number.</small><input name="artistPhone" type="tel" defaultValue={contact?.artist_phone || ""} /></label><label>Manager name<small>Primary manager or representative.</small><input name="managerName" defaultValue={contact?.manager_name || ""} /></label><label>Manager email<small>Manager’s working email.</small><input name="managerEmail" type="email" defaultValue={contact?.manager_email || ""} /></label><label>Manager phone<small>Manager’s direct business number.</small><input name="managerPhone" type="tel" defaultValue={contact?.manager_phone || ""} /></label><label>Emergency contact<small>Name, relationship, and phone number.</small><input name="emergencyContact" defaultValue={contact?.emergency_contact || ""} /></label><label className="full">Mailing address / city<small>Business mailing address or general location.</small><input name="mailingAddress" defaultValue={contact?.mailing_address || ""} /></label><label className="full">Preferred communication<small>Best contact order, hours, and communication boundaries.</small><textarea name="preferredContact" rows={2} defaultValue={contact?.preferred_contact || ""} /></label><label>Instagram<small>Handle or profile URL.</small><input name="instagram" defaultValue={contact?.instagram || ""} /></label><label>TikTok<small>Handle or profile URL.</small><input name="tiktok" defaultValue={contact?.tiktok || ""} /></label><label className="full">Website<small>Official artist website or smart link.</small><input name="website" type="url" defaultValue={contact?.website || ""} /></label><div className="full form-actions"><FormSubmit>Save contact info</FormSubmit></div></form></section>
    </>
  );
}
