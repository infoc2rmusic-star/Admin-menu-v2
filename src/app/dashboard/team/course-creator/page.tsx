import Link from "next/link";
import { AdminTabs } from "@/components/admin-tabs";
import { AiAssistantPanel } from "@/components/ai-assistant";
import { EmptyState, Metric, PageHeader, StatusBadge } from "@/components/page-ui";
import { getAiAssistantLogs } from "@/lib/data";

export const metadata = { title: "AI Assistant" };

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function AiAssistantPage() {
  const logs = await getAiAssistantLogs();
  const confirmed = logs.filter((log) => ["applied", "confirmed"].includes(log.status));
  const requiresConfirmation = logs.filter((log) => log.requires_confirmation);

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="AI assistant"
        description="Draft bios, release copy, workflow notes, bug explanations, and metadata checks with a confirmation-first log trail."
        actions={<Link className="button" href="/dashboard/team">Back to access control</Link>}
      />
      <AdminTabs />
      <div className="metric-grid compact-metrics">
        <Metric label="Assistant logs" value={logs.length} note="Saved recommendations" />
        <Metric label="Confirmed" value={confirmed.length} note="Human-approved entries" />
        <Metric label="Needs confirmation" value={requiresConfirmation.length} note="Sensitive workflows" />
      </div>
      <AiAssistantPanel />
      <section className="section-block">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Assistant review</p>
            <h2>Recent logs</h2>
          </div>
          <span className="queue-count">{logs.length} item{logs.length === 1 ? "" : "s"}</span>
        </div>
        {logs.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Requester</th>
                  <th>Mode</th>
                  <th>Prompt</th>
                  <th>Summary</th>
                  <th>Status</th>
                  <th>Confirmation</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>{log.requester?.full_name || log.requester_id}</td>
                    <td>{log.mode}</td>
                    <td>
                      <strong>{log.prompt}</strong>
                    </td>
                    <td>{log.response_summary}</td>
                    <td><StatusBadge value={log.status} /></td>
                    <td>{log.requires_confirmation ? "Required" : "Optional"}</td>
                    <td>{formatDate(log.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState>No assistant logs yet.</EmptyState>
        )}
      </section>
    </>
  );
}
