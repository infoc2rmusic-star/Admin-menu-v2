import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { FormSubmit } from "@/components/form-submit";
import { MessageBanner } from "@/components/message-banner";
import { loginAction, resetPasswordAction } from "@/app/actions/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();
  return (
    <AuthShell title="Sign in to your HUB" description="Access the artists, releases, rights, distribution, and finance work assigned to your role." footer={<p>Need access? <Link href="/signup">Request an artist account</Link></p>}>
      <MessageBanner error={params.error} notice={params.notice} />
      {!configured ? <div className="demo-callout"><strong>Local preview mode</strong><p>Supabase keys are not connected yet. Preview the complete owner dashboard now.</p><Link className="button primary" href="/dashboard">Open dashboard preview</Link></div> : null}
      <form className="stack-form" action={loginAction}>
        <label>Work email<small>Use the email invited or approved by C2R administration.</small><input name="email" type="email" autoComplete="email" required /></label>
        <label>Password<small>Your password is handled securely by Supabase Auth.</small><input name="password" type="password" autoComplete="current-password" required /></label>
        <FormSubmit>Sign in</FormSubmit>
      </form>
      {configured ? <details className="reset-panel"><summary>Forgot password?</summary><form className="stack-form compact" action={resetPasswordAction}><label>Account email<input name="email" type="email" required /></label><FormSubmit>Send reset email</FormSubmit></form></details> : null}
    </AuthShell>
  );
}

