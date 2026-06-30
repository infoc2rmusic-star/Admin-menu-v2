import type { ReactNode } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

export function AuthShell({ title, description, children, footer }: { title: string; description: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <main className="auth-layout">
      <section className="auth-art" aria-label="C2R Music">
        <div className="auth-art-inner">
          <BrandLogo size="hero" />
          <div className="auth-art-copy">
            <p className="eyebrow">Premium operations</p>
            <h2>Black, gold, and white control for artists, rights, and releases.</h2>
            <p>One secure workspace for approvals, hub routing, AI drafts, and artist-specific data visibility.</p>
          </div>
          <div className="auth-art-stats">
            <div><strong>Secure</strong><span>Server-side permissions</span></div>
            <div><strong>Fast</strong><span>Next.js and Supabase</span></div>
            <div><strong>Private</strong><span>Artist-scoped access</span></div>
          </div>
        </div>
      </section>
      <section className="auth-content">
        <div className="auth-box">
          <Link className="auth-brand" href="/">
            <BrandLogo size="medium" />
            <span><strong>C2R Music</strong><small>Admin platform</small></span>
          </Link>
          <div className="auth-heading">
            <p className="eyebrow">Protected workspace</p>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          {children}
          {footer ? <div className="auth-footer">{footer}</div> : null}
        </div>
      </section>
    </main>
  );
}
