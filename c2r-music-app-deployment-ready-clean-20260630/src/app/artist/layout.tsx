import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArtistShell } from "@/components/artist-shell";
import { BrandLogo } from "@/components/brand-logo";
import { requireAccess } from "@/lib/access";

export default async function ArtistLayout({ children }: { children: ReactNode }) {
  const access = await requireAccess();

  if (access.profile.role !== "artist") {
    redirect("/dashboard");
  }

  if (!access.profile.approved && !access.demo) {
    return (
      <main className="pending-access artist-pending">
        <BrandLogo size="large" />
        <p className="eyebrow">Artist portal locked</p>
        <h1>Approval is still required</h1>
        <p>Your account exists, but a C2R owner or admin must approve artist access before the private portal opens.</p>
        <Link className="button" href="/login">
          Return to sign in
        </Link>
      </main>
    );
  }

  return <ArtistShell profile={access.profile} demo={access.demo}>{children}</ArtistShell>;
}
