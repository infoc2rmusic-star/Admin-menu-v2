"use client";

import { useMemo, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { buildPermissionPreview, defaultRolePermissions } from "@/lib/permissions";
import { roleLabels, type AppRole } from "@/lib/types";

export function PermissionPreviewPanel({ initialRole = "manager" as AppRole }: { initialRole?: AppRole }) {
  const [role, setRole] = useState<AppRole>(initialRole);
  const [artistName, setArtistName] = useState("");

  const permission = defaultRolePermissions[role];
  const preview = useMemo(() => buildPermissionPreview(role, artistName || undefined), [artistName, role]);

  return (
    <section className="permission-preview">
      <div className="section-heading compact">
        <div>
          <p className="eyebrow">Permission test</p>
          <h2>Preview access before saving</h2>
        </div>
        <ShieldCheck size={18} />
      </div>
      <div className="permission-preview-controls">
        <label>
          Role
          <small>Switch the preview to verify a candidate role.</small>
          <select value={role} onChange={(event) => setRole(event.target.value as AppRole)}>
            {Object.entries(roleLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Artist name
          <small>Optional context for artist-scoped permission testing.</small>
          <input value={artistName} onChange={(event) => setArtistName(event.target.value)} placeholder="Nova Lane" />
        </label>
      </div>
      <div className="permission-preview-summary">
        <strong>{permission.label}</strong>
        <p>{permission.description}</p>
      </div>
      <div className="permission-preview-list">
        {preview.map((item) => (
          <div className={`permission-preview-item ${item.allowed ? "allowed" : "denied"}`} key={item.label}>
            <strong>{item.label}</strong>
            <small>{item.reason}</small>
          </div>
        ))}
      </div>
      <div className="permission-preview-hubs">
        {permission.allowed_hubs.map((hub) => (
          <span key={hub}>{hub}</span>
        ))}
      </div>
    </section>
  );
}
