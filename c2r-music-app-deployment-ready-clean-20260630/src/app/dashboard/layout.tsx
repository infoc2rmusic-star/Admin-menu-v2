import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAccess } from "@/lib/access";
import { BrandLogo } from "@/components/brand-logo";
import { DashboardNav } from "@/components/dashboard-nav";
import { DashboardQuickAction } from "@/components/dashboard-quick-action";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const access = await requireAccess();
  if (access.profile.role === "artist") {
    redirect("/artist");
  }
  if (!access.profile.approved && !access.demo) {
    return (
      <main className="pending-access">
        <BrandLogo size="large" />
        <p className="eyebrow">Account pending</p>
        <h1>Approval is still required</h1>
        <p>Your account is valid, but a C2R owner or admin must approve your role and artist assignment before workspace access opens.</p>
        <Link className="button" href="/login">Return to sign in</Link>
      </main>
    );
  }
  return (
    <div className="dashboard-shell">
      <DashboardNav access={access} />
      <main className="dashboard-main">
        <header className="topbar">
          <div><strong>C2R operating system</strong><span>Artist-first label administration</span></div>
          <div className="topbar-actions">
            {access.permissions?.can_manage_users ? <Link className="button" href="/dashboard/team">Admin Control Center</Link> : null}
            <DashboardQuickAction permissions={access.permissions} role={access.profile.role} />
          </div>
        </header>
        <div className="dashboard-content">{children}</div>
      </main>
    </div>
  );
}
