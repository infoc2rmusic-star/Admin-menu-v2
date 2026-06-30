import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader, StatusBadge } from "@/components/page-ui";
import { requireAccess } from "@/lib/access";
import { getReleases } from "@/lib/data";

export const metadata = { title: "Distribution" };

export default async function DistributionPage() {
  const access = await requireAccess();
  if (!["owner", "admin", "manager", "distribution"].includes(access.profile.role)) redirect("/dashboard");
  const releases = await getReleases();
  return <><PageHeader eyebrow="Distro desk" title="Distribution tracking" description="A delivery-focused view of manager submissions, metadata readiness, DSP status, and live releases." /><div className="pipeline-board">{["not_started", "metadata_review", "ready", "delivered", "live"].map((stage) => <section className="pipeline-column" key={stage}><div className="pipeline-heading"><StatusBadge value={stage} /><strong>{releases.filter((release) => release.distribution_status === stage).length}</strong></div>{releases.filter((release) => release.distribution_status === stage).map((release) => <Link href={`/dashboard/releases/${release.id}`} key={release.id}><strong>{release.title}</strong><span>{release.artists?.name || "Unassigned"}</span><small>{release.release_date || "Date TBD"}</small></Link>)}</section>)}</div></>;
}
