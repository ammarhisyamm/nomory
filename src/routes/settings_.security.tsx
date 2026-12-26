import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { SettingsDetail } from "@/components/settings-detail";
import { FieldGroup, PasswordField, TextField } from "@/components/field";
import { toast } from "@/lib/feedback";
import { changePassword } from "@/lib/password-auth";
import { setRecoveryEmail } from "@/lib/password-recovery";

export const Route = createFileRoute("/settings_/security")({
  head: () => ({ meta: [{ title: "Password & security | Nomory" }] }),
  component: SecurityPage,
});
function SecurityPage() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [saving, setSaving] = useState(false);
  const [recoveryEmail, setRecoveryEmailValue] = useState("");
  const [recoveryCurrent, setRecoveryCurrent] = useState("");
  const [savingRecovery, setSavingRecovery] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!current || !next)
      return toast.error("Enter both passwords to continue.", { title: "Password update needed" });
    if (next.length < 8)
      return toast.error("Use at least 8 characters for the new password.", {
        title: "Password is too short",
      });
    setSaving(true);
    try {
      const result = await changePassword({ data: { current, next } });
      if (!result.ok)
        return toast.error(result.error ?? "Try updating your password again.", {
          title: "Password not updated",
        });
      setCurrent("");
      setNext("");
      toast.success("Your password is now up to date.", { title: "Password updated" });
    } catch {
      toast.error("Try updating your password again.", { title: "Password not updated" });
    } finally {
      setSaving(false);
    }
  };
  const saveRecoveryEmail = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!recoveryEmail.includes("@"))
      return toast.error("Enter an email address you can access.", {
        title: "Email address needed",
      });
    setSavingRecovery(true);
    try {
      const result = await setRecoveryEmail({
        data: { email: recoveryEmail, currentPassword: recoveryCurrent },
      });
      if (!result.ok)
        return toast.error(result.error ?? "Try saving your recovery email again.", {
          title: "Recovery email not saved",
        });
      toast.success("Your recovery email is ready for password resets.", {
        title: "Recovery email saved",
      });
      setRecoveryCurrent("");
    } catch {
      toast.error("Try saving your recovery email again.", { title: "Recovery email not saved" });
    } finally {
      setSavingRecovery(false);
    }
  };
  return (
    <SettingsDetail title="Password & security" subtitle="Keep your Nomory account secure.">
      <form onSubmit={submit} className="space-y-8">
        <FieldGroup>
          <PasswordField
            label="Current password"
            value={current}
            onValueChange={setCurrent}
            autoComplete="current-password"
          />
          <PasswordField
            label="New password"
            value={next}
            onValueChange={setNext}
            autoComplete="new-password"
            minLength={8}
          />
        </FieldGroup>
        <button
          type="submit"
          disabled={saving}
          className="primary-button press flex h-14 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-accent-foreground disabled:opacity-60"
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : null} Save new password
        </button>
      </form>
      <form onSubmit={saveRecoveryEmail} className="mt-12 space-y-8 border-t border-border pt-12">
        <div>
          <h2 className="text-[17px] font-semibold">Recovery email</h2>
          <p className="mt-1 text-[14.5px] leading-6 text-muted-foreground">
            Use an email you can access to receive password reset links.
          </p>
        </div>
        <FieldGroup>
          <TextField
            id="recovery-email"
            type="email"
            label="Email address"
            value={recoveryEmail}
            onValueChange={setRecoveryEmailValue}
            autoComplete="email"
            placeholder="you@example.com"
          />
          <PasswordField
            id="recovery-current-password"
            label="Current password"
            value={recoveryCurrent}
            onValueChange={setRecoveryCurrent}
            autoComplete="current-password"
          />
        </FieldGroup>
        <button
          type="submit"
          disabled={savingRecovery}
          className="primary-button press flex h-14 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-accent-foreground disabled:opacity-60"
        >
          {savingRecovery ? <Loader2 className="size-4 animate-spin" /> : null} Save recovery email
        </button>
      </form>
    </SettingsDetail>
  );
}
