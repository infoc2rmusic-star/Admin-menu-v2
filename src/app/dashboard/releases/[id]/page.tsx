import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { updateReleaseWorkflowAction } from "@/app/actions/data";
import { FormSubmit } from "@/components/form-submit";
import { MessageBanner } from "@/components/message-banner";
import { Currency, PageHeader, StatusBadge } from "@/components/page-ui";
import { requireAccess } from "@/lib/access";
import { getRelease } from "@/lib/data";

export default async function ReleaseDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; notice?: string }> }) {
  const [{ id }, query, access] = await Promise.all([params, searchParams, requireAccess()]);
  const release = await getRelease(id);
  if (!release) notFound();
  const canRights = ["owner", "admin", "rights_admin"].includes(access.profile.role);
  const canDistro = ["owner", "admin", "distribution"].includes(access.profile.role);
  const canStage = ["owner", "admin", "manager"].includes(access.profile.role);
  return (
    <>
      <Link className="back-link" href="/dashboard/releases"><ArrowLeft size={16} />Back to releases</Link>
      <PageHeader eyebrow={release.artists?.name || "Release"} title={release.title} description={`${release.release_type.toUpperCase()} · ${release.release_date || "Release date TBD"}`} />
      <MessageBanner error={query.error} notice={query.notice} />
      <div className="release-detail">
        <section className="release-identity"><div className="cover-large">{release.cover_art_url ? <img src={release.cover_art_url} alt={`${release.title} cover`} /> : <span>{release.title.charAt(0)}</span>}</div><div className="status-stack"><div><span>Release stage</span><StatusBadge value={release.status} /></div><div><span>Rights</span><StatusBadge value={release.rights_status} /></div><div><span>Distribution</span><StatusBadge value={release.distribution_status} /></div></div></section>
        <section className="section-block"><div className="section-heading"><div><p className="eyebrow">Metadata</p><h2>Release record</h2></div></div><dl className="detail-grid"><div><dt>UPC</dt><dd>{release.upc || "Pending"}</dd></div><div><dt>ISRC</dt><dd>{release.isrc || "Pending"}</dd></div><div><dt>Songwriters</dt><dd>{release.songwriter || "Not entered"}</dd></div><div><dt>Producers</dt><dd>{release.producer || "Not entered"}</dd></div><div className="full"><dt>Splits</dt><dd>{release.splits || "Not entered"}</dd></div><div><dt>Estimated streams</dt><dd>{release.estimated_streams.toLocaleString()}</dd></div><div><dt>Gross estimate</dt><dd><Currency value={release.estimated_royalty} /></dd></div><div className="full"><dt>Notes</dt><dd>{release.notes || "No notes"}</dd></div></dl></section>
        {(canRights || canDistro || canStage) ? <section className="section-block"><div className="section-heading"><div><p className="eyebrow">Controlled workflow</p><h2>Update status</h2></div></div><form className="form-grid" action={updateReleaseWorkflowAction}><input type="hidden" name="releaseId" value={release.id} />{canStage ? <label>Release stage<small>Overall operating stage.</small><select name="status" defaultValue={release.status}><option value="submitted">Submitted</option><option value="rights_review">Rights review</option><option value="ready">Ready</option><option value="scheduled">Scheduled</option><option value="live">Live</option><option value="archived">Archived</option></select></label> : null}{canRights ? <label>Rights status<small>Clearance and registration progress.</small><select name="rightsStatus" defaultValue={release.rights_status}><option value="needs_review">Needs review</option><option value="in_review">In review</option><option value="cleared">Cleared</option><option value="registered">Registered</option><option value="blocked">Blocked</option></select></label> : null}{canDistro ? <label>Distribution status<small>DSP delivery progress.</small><select name="distributionStatus" defaultValue={release.distribution_status}><option value="not_started">Not started</option><option value="metadata_review">Metadata review</option><option value="ready">Ready</option><option value="delivered">Delivered</option><option value="live">Live</option><option value="returned">Returned</option><option value="blocked">Blocked</option></select></label> : null}<div className="full form-actions"><FormSubmit>Save workflow</FormSubmit></div></form></section> : null}
      </div>
    </>
  );
}

