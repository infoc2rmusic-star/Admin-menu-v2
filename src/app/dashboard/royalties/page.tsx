import { MessageBanner } from "@/components/message-banner";
import { Currency, EmptyState, Metric, PageHeader } from "@/components/page-ui";
import { RoyaltyCalculator } from "@/components/royalty-calculator";
import { getReleases, getRoyaltyEstimates } from "@/lib/data";

export const metadata = { title: "Royalties" };

export default async function RoyaltiesPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const [releases, estimates, params] = await Promise.all([getReleases(), getRoyaltyEstimates(), searchParams]);
  const gross = estimates.reduce((sum, item) => sum + Number(item.gross_estimate || 0), 0);
  const streams = estimates.reduce((sum, item) => sum + Number(item.streams || 0), 0);
  return (
    <>
      <PageHeader eyebrow="Finance planning" title="Royalty estimates" description="Model streaming income by platform and save estimates against each release." />
      <MessageBanner error={params.error} notice={params.notice} />
      <div className="metric-grid compact-metrics"><Metric label="Saved estimates" value={estimates.length} note="Across accessible releases" /><Metric label="Tracked streams" value={streams.toLocaleString()} note="Forecast and reported volume" /><Metric label="Projected gross" value={<Currency value={gross} />} note="Before deductions and splits" /></div>
      <section className="section-block"><div className="section-heading"><div><p className="eyebrow">Calculator</p><h2>Estimate a statement</h2></div></div><RoyaltyCalculator releases={releases} /></section>
      <section className="section-block"><div className="section-heading"><div><p className="eyebrow">History</p><h2>Saved projections</h2></div></div>{estimates.length ? <div className="table-wrap"><table><thead><tr><th>Release</th><th>Platform</th><th>Streams</th><th>Rate</th><th>Gross estimate</th><th>Period</th></tr></thead><tbody>{estimates.map((item) => <tr key={item.id}><td><strong>{item.releases?.title || "Release"}</strong><small className="table-subtext">{item.releases?.artists?.name}</small></td><td>{item.platform}</td><td>{item.streams.toLocaleString()}</td><td>${Number(item.rate_per_stream).toFixed(4)}</td><td><strong><Currency value={Number(item.gross_estimate)} /></strong></td><td>{item.period_start || "—"} {item.period_end ? `to ${item.period_end}` : ""}</td></tr>)}</tbody></table></div> : <EmptyState>No royalty estimates saved yet.</EmptyState>}</section>
    </>
  );
}

