import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleDashed, Plus, Search } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { createHubTaskAction, deleteHubTaskAction, updateHubTaskStatusAction } from "@/app/actions/data";
import { FormSubmit } from "@/components/form-submit";
import { MessageBanner } from "@/components/message-banner";
import { EmptyState, Metric, PageHeader, StatusBadge } from "@/components/page-ui";
import { requireAccess } from "@/lib/access";
import { getArtists, getHubTasks, getReleases } from "@/lib/data";
import { canAccessHub, getHub } from "@/lib/hubs";

const releaseSnapshotHubs = ["manager", "release-ops", "distribution", "finance"];
const releaseDataHubs = ["mrla", ...releaseSnapshotHubs];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const hub = getHub((await params).slug);
  return { title: hub?.label || "Hub" };
}

function hubAction(slug: string, label: string) {
  if (slug === "finance") return { href: "/dashboard/royalties", label: "Open royalties" };
  if (slug === "manager") return { href: "/dashboard/releases/new", label: "Submit release" };
  if (slug === "mrla") return { href: "#manager-submissions", label: "Review submissions" };
  return { href: "#hub-task-form", label: `Add ${label.replace(" Hub", "")} task` };
}

function matchesTask(task: Awaited<ReturnType<typeof getHubTasks>>[number], query: string, status: string, priority: string) {
  const haystack = [
    task.title,
    task.description,
    task.artists?.name,
    task.releases?.title,
    task.profiles?.full_name,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const matchesQuery = !query || haystack.includes(query.toLowerCase());
  const matchesStatus = !status || task.status === status;
  const matchesPriority = !priority || task.priority === priority;
  return matchesQuery && matchesStatus && matchesPriority;
}

export default async function HubPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string; notice?: string; q?: string; status?: string; priority?: string }>;
}) {
  const [{ slug }, query, access] = await Promise.all([params, searchParams, requireAccess()]);
  const hub = getHub(slug);
  if (!hub) notFound();
  if (!canAccessHub(access.profile.role, hub, access.permissions)) redirect("/dashboard");

  const shouldLoadReleases = releaseDataHubs.includes(slug);
  const [tasks, artists, releases] = await Promise.all([
    getHubTasks(slug),
    getArtists(),
    shouldLoadReleases ? getReleases() : Promise.resolve([]),
  ]);
  const search = query.q || "";
  const statusFilter = query.status || "";
  const priorityFilter = query.priority || "";
  const filteredTasks = tasks.filter((task) => matchesTask(task, search, statusFilter, priorityFilter));
  const openTasks = filteredTasks.filter((task) => task.status !== "done");
  const blockers = filteredTasks.filter((task) => task.status === "waiting" || task.priority === "critical");
  const quick = hubAction(slug, hub.label);
  const rightsSubmissions = releases.filter((release) => !["cleared", "registered"].includes(release.rights_status));
  const releaseMatches = releases.filter((release) => {
    if (!search) return true;
    const haystack = [release.title, release.artists?.name, release.upc, release.isrc].filter(Boolean).join(" ").toLowerCase();
    return haystack.includes(search.toLowerCase());
  });

  return (
    <>
      <PageHeader
        eyebrow={hub.eyebrow}
        title={hub.label}
        description={hub.description}
        actions={<><Link className="button" href={`/dashboard/hubs/${slug}/export`}>Export CSV</Link><Link className="button primary" href={quick.href}>{quick.label}<ArrowRight size={16} /></Link></>}
      />
      <MessageBanner error={query.error} notice={query.notice} />
      <div className="metric-grid hub-metrics">
        <Metric label="Open tasks" value={openTasks.length} note="Filtered by current search" />
        <Metric label="Blockers" value={blockers.length} note="Waiting or critical" />
        <Metric label="Visible artists" value={artists.length} note="Controlled by assignments" />
        {slug === "merch" ? (
          <Metric label="Sales tasks" value={filteredTasks.length} note="Clothes, bundles, and music sales" />
        ) : (
          <Metric label="Active releases" value={releases.filter((release) => !["live", "archived"].includes(release.status)).length} note="Across accessible artists" />
        )}
      </div>

      <details className="create-panel" open={Boolean(search || statusFilter || priorityFilter)} id="hub-filters">
        <summary><Search size={17} />Search and filters</summary>
        <form className="form-grid" method="get">
          <label className="full">
            Search
            <small>{slug === "merch" ? "Search tasks, artists, products, storefronts, sales channels, and assignees." : "Search tasks, artists, releases, and assignees."}</small>
            <input name="q" defaultValue={search} placeholder="Search this hub..." />
          </label>
          <label>
            Status
            <small>Filter the task queue by workflow state.</small>
            <select name="status" defaultValue={statusFilter}>
              <option value="">All statuses</option>
              <option value="todo">Todo</option>
              <option value="in_progress">In progress</option>
              <option value="waiting">Waiting</option>
              <option value="done">Done</option>
            </select>
          </label>
          <label>
            Priority
            <small>Show only the most urgent work.</small>
            <select name="priority" defaultValue={priorityFilter}>
              <option value="">All priorities</option>
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </label>
          <div className="full form-actions hub-filter-actions">
            <button className="button" type="submit">Apply filters</button>
            <Link className="button" href={`/dashboard/hubs/${slug}`}>Reset</Link>
          </div>
        </form>
      </details>

      {slug === "mrla" ? (
        <section className="section-block" id="manager-submissions">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Manager submissions</p>
              <h2>Clearance and registration queue</h2>
            </div>
            <span className="queue-count">{rightsSubmissions.length} open</span>
          </div>
          {rightsSubmissions.length ? (
            <div className="table-wrap embedded-table">
              <table>
                <thead>
                  <tr>
                    <th>Release</th>
                    <th>Artist</th>
                    <th>Rights</th>
                    <th>Distribution</th>
                    <th>Release date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rightsSubmissions.map((release) => (
                    <tr key={release.id}>
                      <td>
                        <strong>{release.title}</strong>
                        <small className="table-subtext">{release.upc || "UPC pending"} · {release.isrc || "ISRC pending"}</small>
                      </td>
                      <td>{release.artists?.name || "Unassigned"}</td>
                      <td><StatusBadge value={release.rights_status} /></td>
                      <td><StatusBadge value={release.distribution_status} /></td>
                      <td>{release.release_date || "TBD"}</td>
                      <td><Link className="button compact" href={`/dashboard/releases/${release.id}`}>Review</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState>No manager releases need MRLA review right now.</EmptyState>
          )}
        </section>
      ) : null}

      {releaseSnapshotHubs.includes(slug) ? (
        <section className="section-block">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Release queue</p>
              <h2>Release pipeline snapshot</h2>
            </div>
            <span className="queue-count">{releaseMatches.length} matches</span>
          </div>
          {releaseMatches.length ? (
            <div className="table-wrap embedded-table">
              <table>
                <thead>
                  <tr>
                    <th>Release</th>
                    <th>Artist</th>
                    <th>Stage</th>
                    <th>Rights</th>
                    <th>Distribution</th>
                  </tr>
                </thead>
                <tbody>
                  {releaseMatches.map((release) => (
                    <tr key={release.id}>
                      <td>
                        <strong>{release.title}</strong>
                        <small className="table-subtext">{release.upc || "UPC pending"} · {release.isrc || "ISRC pending"}</small>
                      </td>
                      <td>{release.artists?.name || "Unassigned"}</td>
                      <td><StatusBadge value={release.status} /></td>
                      <td><StatusBadge value={release.rights_status} /></td>
                      <td><StatusBadge value={release.distribution_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState>No releases match the current filters.</EmptyState>
          )}
        </section>
      ) : null}

      <div className="hub-layout">
        <section className="section-block">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Task desk</p>
              <h2>Hub queue</h2>
            </div>
            <span className="queue-count">{openTasks.length} open</span>
          </div>
          {filteredTasks.length ? (
            <div className="hub-task-list">
              {filteredTasks.map((task) => (
                <article className="hub-task-row" key={task.id}>
                  <span className="task-state">{task.status === "done" ? <CheckCircle2 size={19} /> : <CircleDashed size={19} />}</span>
                  <div>
                    <strong>{task.title}</strong>
                    <p>{task.description || "No additional instructions."}</p>
                    <small>{[task.artists?.name, task.profiles?.full_name, task.due_date ? `Due ${task.due_date}` : null].filter(Boolean).join(" · ") || "Unassigned"}</small>
                    {task.release_id && slug !== "merch" ? <Link className="task-release-link" href={`/dashboard/releases/${task.release_id}`}>Open linked release</Link> : null}
                  </div>
                  <div className="task-controls">
                    <StatusBadge value={task.priority} />
                    <form action={updateHubTaskStatusAction}>
                      <input type="hidden" name="hubKey" value={slug} />
                      <input type="hidden" name="taskId" value={task.id} />
                      <input type="hidden" name="status" value={task.status === "done" ? "todo" : "done"} />
                      <button className="button compact" type="submit">{task.status === "done" ? "Reopen" : "Done"}</button>
                    </form>
                    <form action={deleteHubTaskAction}>
                      <input type="hidden" name="hubKey" value={slug} />
                      <input type="hidden" name="taskId" value={task.id} />
                      <button className="button compact danger" type="submit">Delete</button>
                    </form>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState>No tasks match the current filters.</EmptyState>
          )}
        </section>

        <div className="hub-side">
          <section className="section-block">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Operating rhythm</p>
                <h2>Core workflow</h2>
              </div>
            </div>
            <ol className="workflow-list">
              {hub.workflows.map((workflow, index) => (
                <li key={workflow}>
                  <span>{index + 1}</span>
                  <p>{workflow}</p>
                </li>
              ))}
            </ol>
          </section>
          <details className="create-panel" id="hub-task-form">
            <summary><Plus size={17} />Add {hub.label.replace(" Hub", "")} task</summary>
            <form className="form-grid hub-task-form" action={createHubTaskAction}>
              <input type="hidden" name="hubKey" value={slug} />
              <input type="hidden" name="assignedTo" value={access.userId} />
              <label className="full">
                Task title
                <small>{slug === "merch" ? "Use a clear merch sales outcome: clothing drop, bundle, storefront update, inventory count, or music sales push." : "Use one clear, actionable outcome for this hub."}</small>
                <input name="title" required />
              </label>
              <label className="full">
                Instructions
                <small>{slug === "merch" ? "Add clothing item, size run, SKU, music format, storefront, quantity, fulfillment note, sales target, or approval blocker." : "Add the context, files, approval owner, or blocker that this department needs."}</small>
                <textarea name="description" rows={3} />
              </label>
              <label>
                Artist
                <small>Optional artist connection.</small>
                <select name="artistId">
                  <option value="">Company task</option>
                  {artists.map((artist) => (
                    <option value={artist.id} key={artist.id}>{artist.name}</option>
                  ))}
                </select>
              </label>
              {slug === "merch" ? null : (
                <label>
                  Related release
                  <small>Connect the task to a release when it belongs to the pipeline.</small>
                  <select name="releaseId">
                    <option value="">No release link</option>
                    {releases.map((release) => (
                      <option value={release.id} key={release.id}>{release.artists?.name || "Artist"} - {release.title}</option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Priority
                <small>Use critical only for true blockers.</small>
                <select name="priority" defaultValue="normal">
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                  <option value="low">Low</option>
                </select>
              </label>
              <label>
                Due date
                <small>Deadline visible to the hub team.</small>
                <input name="dueDate" type="date" />
              </label>
              <div className="full form-actions">
                <FormSubmit>Add {hub.label.replace(" Hub", "")} task</FormSubmit>
              </div>
            </form>
          </details>
        </div>
      </div>
    </>
  );
}
