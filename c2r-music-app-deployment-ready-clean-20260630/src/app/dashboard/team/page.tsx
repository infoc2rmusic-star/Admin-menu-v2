import Link from "next/link";
import { inviteTeamMemberAction, saveHubConfigurationAction, saveRolePermissionsAction, setTeamApprovalAction } from "@/app/actions/data";
import { AdminTabs } from "@/components/admin-tabs";
import { FormSubmit } from "@/components/form-submit";
import { MessageBanner } from "@/components/message-banner";
import { EmptyState, Metric, PageHeader, StatusBadge } from "@/components/page-ui";
import { PermissionPreviewPanel } from "@/components/permission-preview";
import { getAiAssistantLogs, getArtists, getAuditLogs, getHubConfigurations, getRolePermissions, getTeam } from "@/lib/data";
import { hubDefinitions, hubGroups } from "@/lib/hubs";
import { roleLabels, type HubConfiguration, type Profile, type RolePermissionRecord } from "@/lib/types";

export const metadata = { title: "Admin Control Center" };

function artistAccess(member: Profile) {
  return member.artist_memberships?.map((membership) => membership.artists?.name).filter(Boolean).join(", ") || "No artist assignment";
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function roleConfigSummary(permission: RolePermissionRecord) {
  const flags = [
    permission.can_manage_users ? "Users" : null,
    permission.can_manage_roles ? "Roles" : null,
    permission.can_manage_artist_access ? "Artist access" : null,
    permission.can_edit_hub_builder ? "Hub builder" : null,
    permission.can_view_audit_logs ? "Audit logs" : null,
  ].filter(Boolean);

  return flags.length ? flags.join(" · ") : "No admin controls enabled";
}

function hubConfigDefaults(config?: HubConfiguration) {
  return {
    columns: config?.table_columns.join(", ") || "",
    formFields: JSON.stringify(config?.form_fields || [], null, 2),
    filters: JSON.stringify(config?.filters || [], null, 2),
  };
}

function HubConfigCard({ hub, config }: { hub: (typeof hubDefinitions)[number]; config?: HubConfiguration }) {
  const defaults = hubConfigDefaults(config);
  return (
    <details className="hub-config-panel">
      <summary>
        <span>
          <strong>{hub.label}</strong>
          <small>{config?.description || hub.description}</small>
        </span>
        <span className="queue-count">{config?.table_columns.length || 0} columns</span>
      </summary>
      <form className="form-grid hub-config-form" action={saveHubConfigurationAction}>
        <input type="hidden" name="hubKey" value={hub.slug} />
        <label>
          Label
          <small>Visible in the hub navigation and control center.</small>
          <input name="label" defaultValue={config?.label || hub.label} />
        </label>
        <label>
          Description
          <small>Explain what this hub is for and who it serves.</small>
          <textarea name="description" rows={3} defaultValue={config?.description || hub.description} />
        </label>
        <label className="full">
          Table columns
          <small>Comma-separated column names used by the hub builder.</small>
          <input name="tableColumns" defaultValue={defaults.columns} placeholder="title, artist, status, due_date" />
        </label>
        <label className="full">
          Form fields JSON
          <small>JSON array of field definitions for the hub form builder.</small>
          <textarea name="formFieldsJson" rows={6} defaultValue={defaults.formFields} />
        </label>
        <label className="full">
          Filters JSON
          <small>JSON array of filters and options shown in the hub table.</small>
          <textarea name="filtersJson" rows={5} defaultValue={defaults.filters} />
        </label>
        <div className="full form-actions">
          <FormSubmit>Save hub config</FormSubmit>
        </div>
      </form>
    </details>
  );
}

function RolePermissionCard({ permission }: { permission: RolePermissionRecord }) {
  return (
    <details className="hub-config-panel">
      <summary>
        <span>
          <strong>{permission.label}</strong>
          <small>{permission.description}</small>
        </span>
        <span className="queue-count">{permission.allowed_hubs.length} hubs</span>
      </summary>
      <form className="form-grid hub-config-form" action={saveRolePermissionsAction}>
        <input type="hidden" name="role" value={permission.role} />
        <label>
          Label
          <small>Override the display label for this role.</small>
          <input name="label" defaultValue={permission.label} />
        </label>
        <label>
          Description
          <small>Summarize the role's responsibilities.</small>
          <textarea name="description" rows={3} defaultValue={permission.description} />
        </label>
        <label className="full">
          Allowed hubs
          <small>Comma-separated hub slugs. This controls server-side access.</small>
          <textarea name="allowedHubs" rows={2} defaultValue={permission.allowed_hubs.join(", ")} />
        </label>
        <label>
          <span>Manage users</span>
          <input defaultChecked={permission.can_manage_users} name="canManageUsers" type="checkbox" />
        </label>
        <label>
          <span>Manage roles</span>
          <input defaultChecked={permission.can_manage_roles} name="canManageRoles" type="checkbox" />
        </label>
        <label>
          <span>Artist access</span>
          <input defaultChecked={permission.can_manage_artist_access} name="canManageArtistAccess" type="checkbox" />
        </label>
        <label>
          <span>Hub builder</span>
          <input defaultChecked={permission.can_edit_hub_builder} name="canEditHubBuilder" type="checkbox" />
        </label>
        <label>
          <span>AI assistant</span>
          <input defaultChecked={permission.can_use_ai_assistant} name="canUseAiAssistant" type="checkbox" />
        </label>
        <label>
          <span>Audit logs</span>
          <input defaultChecked={permission.can_view_audit_logs} name="canViewAuditLogs" type="checkbox" />
        </label>
        <label>
          <span>Private artist data</span>
          <input defaultChecked={permission.can_view_private_artist_data} name="canViewPrivateArtistData" type="checkbox" />
        </label>
        <div className="full form-actions">
          <FormSubmit>Save permissions</FormSubmit>
        </div>
      </form>
    </details>
  );
}

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const [team, artists, permissions, hubConfigurations, auditLogs, aiLogs, params] = await Promise.all([
    getTeam(),
    getArtists(),
    getRolePermissions(),
    getHubConfigurations(),
    getAuditLogs(),
    getAiAssistantLogs(),
    searchParams,
  ]);

  const pending = team.filter((member) => !member.approved);
  const approved = team.filter((member) => member.approved);
  const artistAssignments = team.reduce(
    (count, member) => count + (member.artist_memberships?.length || 0),
    0,
  );
  const hubConfigByKey = new Map(hubConfigurations.map((config) => [config.hub_key, config]));
  const aiConfirmed = aiLogs.filter((log) => ["applied", "confirmed"].includes(log.status)).length;

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Admin Control Center"
        description="Manage users, roles, artist access, hub builder settings, audit trails, and AI assistant logs from one secure workspace."
        actions={<Link className="button" href="/dashboard/team/course-creator">Open AI assistant</Link>}
      />
      <AdminTabs />
      <MessageBanner error={params.error} notice={params.notice} />
      <div className="metric-grid compact-metrics">
        <Metric label="Approved users" value={approved.length} note="Active in the workspace" />
        <Metric label="Pending approvals" value={pending.length} note="Waiting for review" />
        <Metric label="Artist assignments" value={artistAssignments} note="Private access links" />
      </div>
      <div className="section-tabs local-tabs">
        <a href="#users">Users</a>
        <a href="#permissions">Permissions</a>
        <a href="#hub-builder">Hub builder</a>
        <a href="#logs">Logs</a>
      </div>

      <section className="section-block" id="users">
        <div className="section-heading">
          <div>
            <p className="eyebrow">User management</p>
            <h2>Approvals and invitations</h2>
          </div>
          <span className="queue-count">{pending.length} pending</span>
        </div>

        {pending.length ? (
          <div className="approval-list">
            {pending.map((member) => (
              <article className="approval-card" key={member.id}>
                <div>
                  <strong>{member.full_name}</strong>
                  <small>{member.email}</small>
                </div>
                <form className="form-grid approval-form" action={setTeamApprovalAction}>
                  <input type="hidden" name="userId" value={member.id} />
                  <input type="hidden" name="approved" value="true" />
                  <label>
                    Role
                    <small>Pick the narrowest role that fits the job.</small>
                    <select name="role" defaultValue={member.role}>
                      {Object.entries(roleLabels).map(([value, label]) => (
                        <option value={value} key={value}>{label}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Artist assignment
                    <small>Assign only if this account needs artist-scoped access.</small>
                    <select name="artistId">
                      <option value="">No assignment</option>
                      {artists.map((artist) => (
                        <option value={artist.id} key={artist.id}>{artist.name}</option>
                      ))}
                    </select>
                  </label>
                  <div className="full form-actions">
                    <FormSubmit>Approve account</FormSubmit>
                  </div>
                </form>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState>No pending accounts right now.</EmptyState>
        )}

        <details className="create-panel">
          <summary>Invite a team member</summary>
          <form className="form-grid" action={inviteTeamMemberAction}>
            <label>
              Full name
              <small>Name displayed throughout the workspace.</small>
              <input name="fullName" required />
            </label>
            <label>
              Email
              <small>Supabase sends the invitation directly.</small>
              <input name="email" type="email" required />
            </label>
            <label>
              Role
              <small>Controls which hub surfaces are available.</small>
              <select name="role" defaultValue="artist">
                {Object.entries(roleLabels).map(([value, label]) => (
                  <option value={value} key={value}>{label}</option>
                ))}
              </select>
            </label>
            <label>
              Artist assignment
              <small>Leave blank for company-wide roles.</small>
              <select name="artistId">
                <option value="">No assignment</option>
                {artists.map((artist) => (
                  <option value={artist.id} key={artist.id}>{artist.name}</option>
                ))}
              </select>
            </label>
            <div className="full form-actions">
              <FormSubmit>Send invitation</FormSubmit>
            </div>
          </form>
        </details>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Member</th>
                <th>Role</th>
                <th>Artist access</th>
                <th>Status</th>
                <th>Created</th>
                <th>Control</th>
              </tr>
            </thead>
            <tbody>
              {team.map((member) => (
                <tr key={member.id}>
                  <td>
                    <strong>{member.full_name}</strong>
                    <small className="table-subtext">{member.email}</small>
                  </td>
                  <td>{roleLabels[member.role]}</td>
                  <td>{artistAccess(member)}</td>
                  <td><StatusBadge value={member.approved ? "active" : "pending"} /></td>
                  <td>{formatDate(member.created_at)}</td>
                  <td>
                    {member.approved ? (
                      <form action={setTeamApprovalAction}>
                        <input type="hidden" name="userId" value={member.id} />
                        <input type="hidden" name="approved" value="false" />
                        <button className="button compact" type="submit">Suspend</button>
                      </form>
                    ) : (
                      <span className="table-subtext">Use approval queue</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section-block" id="permissions">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Role governance</p>
            <h2>Permission preview and editing</h2>
          </div>
          <span className="queue-count">{permissions.length} roles</span>
        </div>
        <div className="permission-section">
          <PermissionPreviewPanel />
          <div className="permission-grid">
            {permissions.map((permission) => (
              <article className="permission-card" key={permission.role}>
                <div className="permission-card-head">
                  <div>
                    <strong>{permission.label}</strong>
                    <small>{permission.description}</small>
                  </div>
                  <StatusBadge value={permission.role === "owner" || permission.role === "admin" ? "active" : "pending"} />
                </div>
                <p className="permission-summary">{roleConfigSummary(permission)}</p>
                <div className="permission-chip-row">
                  {permission.allowed_hubs.map((hub) => (
                    <span key={hub}>{hub}</span>
                  ))}
                </div>
                <RolePermissionCard permission={permission} />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-block" id="hub-builder">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Hub builder</p>
            <h2>Custom columns and form fields</h2>
          </div>
          <span className="queue-count">{hubDefinitions.length} hubs</span>
        </div>
        <div className="hub-builder-groups">
          {hubGroups.map((group) => (
            <div className="hub-builder-group" key={group}>
              <div className="section-heading compact">
                <div>
                  <p className="eyebrow">{group}</p>
                  <h2>{group} hubs</h2>
                </div>
              </div>
              <div className="hub-config-grid">
                {hubDefinitions
                  .filter((hub) => hub.group === group)
                  .map((hub) => (
                    <HubConfigCard config={hubConfigByKey.get(hub.slug)} hub={hub} key={hub.slug} />
                  ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section-block" id="logs">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Audit</p>
            <h2>Security and assistant logs</h2>
          </div>
          <span className="queue-count">{auditLogs.length} audit entries · {aiConfirmed} confirmed AI logs</span>
        </div>
        <div className="split-layout admin-log-layout">
          <section className="section-block">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Audit log</p>
                <h2>Critical actions</h2>
              </div>
            </div>
            {auditLogs.length ? (
              <div className="table-wrap embedded-table">
                <table>
                  <thead>
                    <tr>
                      <th>Actor</th>
                      <th>Action</th>
                      <th>Resource</th>
                      <th>Hub</th>
                      <th>Details</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((entry) => (
                      <tr key={entry.id}>
                        <td>{entry.actor_name || entry.actor_id}</td>
                        <td>{entry.action}</td>
                        <td>{entry.resource_type}</td>
                        <td>{entry.hub_key || "—"}</td>
                        <td className="table-json">{JSON.stringify(entry.details || {})}</td>
                        <td>{formatDate(entry.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState>No audit entries yet.</EmptyState>
            )}
          </section>

          <section className="section-block">
            <div className="section-heading">
              <div>
                <p className="eyebrow">AI logs</p>
                <h2>Assistant review queue</h2>
              </div>
              <Link href="/dashboard/team/course-creator">Open assistant</Link>
            </div>
            {aiLogs.length ? (
              <div className="thread-list assistant-log-list">
                {aiLogs.map((log) => (
                  <article className="thread-link thread-static" key={log.id}>
                    <div className="thread-copy">
                      <strong>{log.requester?.full_name || log.requester_id}</strong>
                      <small>{log.mode} · {log.requires_confirmation ? "Confirmation required" : "No confirmation required"}</small>
                      <p>{log.prompt}</p>
                    </div>
                    <div className="thread-meta">
                      <StatusBadge value={log.status} />
                      <small>{formatDate(log.created_at)}</small>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState>No AI assistant logs yet.</EmptyState>
            )}
          </section>
        </div>
      </section>
    </>
  );
}
