import Link from "next/link";
import { ArrowLeft, FileDown, FileSignature, Plus } from "lucide-react";
import { notFound } from "next/navigation";
import { createArtistContractAction } from "@/app/actions/data";
import { ArtistTabs } from "@/components/artist-tabs";
import { DeleteArtistContract } from "@/components/delete-artist-contract";
import { FormSubmit } from "@/components/form-submit";
import { MessageBanner } from "@/components/message-banner";
import { Metric, PageHeader, StatusBadge } from "@/components/page-ui";
import { getArtist, getArtistContracts } from "@/lib/data";
import { statusLabel } from "@/lib/types";

export default async function ArtistContractsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; notice?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [artist, contracts] = await Promise.all([getArtist(id), getArtistContracts(id)]);
  if (!artist) notFound();
  const signed = contracts.filter((contract) => contract.status === "signed").length;
  const review = contracts.filter((contract) => ["draft", "review", "sent"].includes(contract.status)).length;
  const expiring = contracts.filter((contract) => contract.expiration_date && new Date(contract.expiration_date).getTime() <= Date.now() + 90 * 86400000 && new Date(contract.expiration_date).getTime() >= Date.now()).length;
  return (
    <>
      <Link className="back-link" href="/dashboard/artists"><ArrowLeft size={16} />Back to artists</Link>
      <PageHeader eyebrow="Artist contracts" title={`${artist.name} agreements`} description="Private agreements, licensing documents, status dates, counterparties, and renewal visibility." />
      <ArtistTabs artistId={artist.id} />
      <MessageBanner error={query.error} notice={query.notice} />
      <div className="metric-grid hub-metrics"><Metric label="Contracts" value={contracts.length} note="Visible to assigned team" /><Metric label="Signed" value={signed} note="Fully executed" /><Metric label="In progress" value={review} note="Draft, review, or sent" /><Metric label="Expiring soon" value={expiring} note="Within 90 days" /></div>
      <details className="create-panel"><summary><Plus size={17} />Upload contract</summary><form className="form-grid" action={createArtistContractAction}><input type="hidden" name="artistId" value={artist.id} /><label>Contract title<small>Clear agreement name used by the team.</small><input name="title" required /></label><label>Contract type<small>Category for reporting and renewal review.</small><select name="contractType"><option value="artist_agreement">Artist agreement</option><option value="distribution">Distribution</option><option value="management">Management</option><option value="producer">Producer</option><option value="license">License</option><option value="nda">NDA</option><option value="other">Other</option></select></label><label>Status<small>Current execution stage.</small><select name="status"><option value="draft">Draft</option><option value="review">Review</option><option value="sent">Sent</option><option value="signed">Signed</option><option value="expired">Expired</option><option value="terminated">Terminated</option></select></label><label>Counterparty<small>Company or person on the other side.</small><input name="counterparty" /></label><label>Effective date<small>Date the agreement begins.</small><input name="effectiveDate" type="date" /></label><label>Expiration date<small>Leave blank for an open-ended agreement.</small><input name="expirationDate" type="date" /></label><label className="full file-drop">Contract file<small>Private PDF, DOC, or DOCX up to 20 MB.</small><input name="contractFile" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required /></label><label className="full">Notes<small>Renewal terms, obligations, missing signatures, or legal review notes.</small><textarea name="notes" rows={3} /></label><div className="full form-actions"><FormSubmit>Upload contract</FormSubmit></div></form></details>
      <section className="section-block"><div className="section-heading"><div><p className="eyebrow">Document vault</p><h2>Artist contracts</h2></div></div>{contracts.length ? <div className="contract-list">{contracts.map((contract) => <article key={contract.id}><span className="contract-file-icon"><FileSignature size={19} /></span><div><strong>{contract.title}</strong><p>{statusLabel(contract.contract_type)} · {contract.counterparty || "No counterparty"}</p><small>{contract.effective_date ? `Effective ${contract.effective_date}` : "Effective date pending"}{contract.expiration_date ? ` · Expires ${contract.expiration_date}` : ""}</small>{contract.notes ? <em>{contract.notes}</em> : null}</div><StatusBadge value={contract.status} /><div className="contract-actions">{contract.file_url ? <a className="icon-button" href={contract.file_url} target="_blank" rel="noreferrer" title="Open private contract" aria-label="Open private contract"><FileDown size={16} /></a> : <span className="file-pending">Preview</span>}<DeleteArtistContract artistId={artist.id} contractId={contract.id} /></div></article>)}</div> : <div className="empty-state">No contracts uploaded for this artist.</div>}</section>
    </>
  );
}
