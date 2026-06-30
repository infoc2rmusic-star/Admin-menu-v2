import Link from "next/link";
import { ArrowRight, Disc3 } from "lucide-react";
import { getDashboardData } from "@/lib/data";
import { Currency, EmptyState, Metric, PageHeader, StatusBadge } from "@/components/page-ui";

export const metadata = { title: "Overview" };

export default async function DashboardPage() {
  const { access, artists, releases, royalties, teamCount } = await getDashboardData();
  const active = releases.filter((release) => !["live", "archived"].includes(release.status));
  const rightsQueue = releases.filter((release) => !["cleared", "registered"].includes(release.rights_status));
  const projected = royalties.reduce((sum, item) => sum + Number(item.gross_estimate || 0), 0);
  return (
    <>
      <PageHeader eyebrow="Command center" title={`Welcome, ${access.profile.full_name.split(" ")[0]}`} description="A live view of artist activity, release readiness, rights clearance, distribution, and royalty projections." />
      <section className="brand-strip premium-banner">
        <div>
          <p className="eyebrow">C2R Music</p>
          <h2>Premium operations for admin, artist, and release workflows.</h2>
        </div>
        <div className="brand-strip-stats">
          <span>Secure access</span>
          <span>Artist-scoped data</span>
          <span>Deployment ready</span>
        </div>
      </section>
      <div className="metric-grid">
        <Metric label="Artists" value={artists.length} note="Visible to your role" />
        <Metric label="Active releases" value={active.length} note="Moving toward release" />
        <Metric label="Rights queue" value={rightsQueue.length} note="Needs clearance or registration" />
        <Metric label="Royalty estimate" value={<Currency value={projected} />} note="Saved gross projections" />
        {teamCount !== null ? <Metric label="Active team" value={teamCount} note="Approved accounts" /> : null}
      </div>
      <div className="split-layout">
        <section className="section-block">
          <div className="section-heading"><div><p className="eyebrow">Priority work</p><h2>Release pipeline</h2></div><Link href="/dashboard/releases">All releases <ArrowRight size={16} /></Link></div>
          {active.length ? <div className="data-list">{active.slice(0, 6).map((release) => <Link className="data-row" href={`/dashboard/releases/${release.id}`} key={release.id}><span className="row-icon"><Disc3 size={18} /></span><span className="row-copy"><strong>{release.title}</strong><small>{release.artists?.name || "Unassigned artist"} · {release.release_date || "Date TBD"}</small></span><StatusBadge value={release.status} /></Link>)}</div> : <EmptyState>No active releases yet.</EmptyState>}
        </section>
        <section className="section-block">
          <div className="section-heading"><div><p className="eyebrow">Operational checks</p><h2>Readiness</h2></div></div>
          <div className="readiness-list">
            <Link href="/dashboard/releases"><span>Metadata and cover art</span><strong>{releases.filter((r) => !r.upc || !r.isrc || !r.cover_art_path).length} open</strong></Link>
            <Link href="/dashboard/releases"><span>Rights clearance</span><strong>{rightsQueue.length} open</strong></Link>
            <Link href="/dashboard/distribution"><span>Distribution delivery</span><strong>{releases.filter((r) => !["delivered", "live"].includes(r.distribution_status)).length} open</strong></Link>
            <Link href="/dashboard/royalties"><span>Royalty estimates</span><strong>{royalties.length} saved</strong></Link>
          </div>
        </section>
      </div>
    </>
  );
}
