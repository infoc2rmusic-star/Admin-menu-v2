import Link from "next/link";
import { signupAction } from "@/app/actions/auth";
import { AuthShell } from "@/components/auth-shell";
import { FormSubmit } from "@/components/form-submit";
import { MessageBanner } from "@/components/message-banner";

export const metadata = { title: "Request access" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return (
    <AuthShell title="Request artist access" description="New accounts remain pending until a C2R owner or admin approves the request." footer={<p>Already approved? <Link href="/login">Return to sign in</Link></p>}>
      <MessageBanner error={params.error} />
      <form className="stack-form" action={signupAction}>
        <label>Full name<small>Use your legal or professional name as it should appear to the team.</small><input name="fullName" autoComplete="name" required /></label>
        <label>Email<small>This becomes your C2R HUB login.</small><input name="email" type="email" autoComplete="email" required /></label>
        <label>Password<small>Use at least 8 characters.</small><input name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
        <FormSubmit>Submit account request</FormSubmit>
      </form>
    </AuthShell>
  );
}

