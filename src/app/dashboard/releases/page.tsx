import Link from "next/link";
import { Plus } from "lucide-react";
import { MessageBanner } from "@/components/message-banner";
import { EmptyState, PageHeader, StatusBadge } from "@/components/page-ui";
import { getReleases } from "@/lib/data";
import { statusLabel } from "@/lib/types";

export const metadata = { title: "Releases" };

export default async function ReleasesPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const [releases, params] = await Promise.all([getReleases(), searchParams]);
  return (
    <>
      <PageHeader eyebrow="Release operations" title="Release pipeline" description="Manager submissions flow directly into rights clearance and distribution tracking." actions={<Link className="button primary" href="/dashboard/releases/new"><Plus size={17} />Submit release</Link>} />
      <MessageBanner error={params.error} notice={params.notice} />
      {releases.length ? <div className="table-wrap"><table><thead><tr><th>Release</th><th>Artist</th><th>Date</th><th>Stage</th><th>Rights</th><th>Distribution</th></tr></thead><tbody>{releases.map((release) => <tr key={release.id}><td><Link className="release-cell" href={`/dashboard/releases/${release.id}`}><span className="cover-thumb">{release.cover_art_url ? <img src={release.cover_art_url} alt="" /> : release.title.charAt(0)}</span><span><strong>{release.title}</strong><small>{statusLabel(release.release_type)} · {release.upc || "UPC pending"}</small></span></Link></td><td>{release.artists?.name || "Unassigned"}</td><td>{release.release_date || "TBD"}</td><td><StatusBadge value={release.status} /></td><td><StatusBadge value={release.rights_status} /></td><td><StatusBadge value={release.distribution_status} /></td></tr>)}</tbody></table></div> : <EmptyState>No releases submitted yet.</EmptyState>}
    </>
  );
}

