import { CheckCircle2, CircleAlert } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { PageHeader } from "@/components/page-ui";
import { requireAccess } from "@/lib/access";
import { appUrl, deploymentServerIp, getDisplayHost } from "@/lib/deployment";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { roleLabels } from "@/lib/types";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const access = await requireAccess();
  const connected = isSupabaseConfigured();
  return (
    <>
      <PageHeader eyebrow="Workspace settings" title="Account and deployment" description="Review the current role, backend connection, and production domain target." />
      <section className="settings-list">
        <div><span>Brand logo</span><strong><BrandLogo size="medium" />C2R neon sign</strong><small>Used across the dashboard, artist portal, auth screens, loading states, and pending access screens.</small></div>
        <div><span>Signed-in profile</span><strong>{access.profile.full_name}</strong><small>{access.profile.email}</small></div>
        <div><span>Team role</span><strong>{roleLabels[access.profile.role]}</strong><small>Enforced by application pages and Supabase RLS.</small></div>
        <div><span>Supabase backend</span><strong className={connected ? "connection-ok" : "connection-warn"}>{connected ? <CheckCircle2 size={17} /> : <CircleAlert size={17} />}{connected ? "Connected" : "Preview mode"}</strong><small>{connected ? "Authentication and database requests are live." : "Add environment variables to activate production data."}</small></div>
        <div><span>Production domain</span><strong>{getDisplayHost(appUrl)}</strong><small>Use this as the public app URL and Supabase Auth callback host.</small></div>
        <div><span>Server IP</span><strong>{deploymentServerIp}</strong><small>Point DNS to this server only if the app is hosted on your own server instead of Vercel.</small></div>
      </section>
    </>
  );
}
