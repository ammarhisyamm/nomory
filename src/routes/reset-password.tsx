import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { FieldGroup, PasswordField } from "@/components/field";
import { resetPassword } from "@/lib/password-recovery";

export const Route = createFileRoute("/reset-password")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search["token"] === "string" ? search["token"] : "",
  }),
  head: () => ({ meta: [{ title: "Choose a new password — Nomory" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const { token } = Route.useSearch();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!/^[a-f0-9]{64}$/.test(token))
      return setError("Link reset tidak valid atau sudah kedaluwarsa.");
    if (password.length < 8) return setError("Password minimal 8 karakter.");
    if (password !== confirm) return setError("Konfirmasi password belum sama.");
    setBusy(true);
    try {
      const result = await resetPassword({ data: { token, password } });
      if (!result.ok)
        return setError(result.error ?? "Link reset tidak valid atau sudah kedaluwarsa.");
      navigate({ to: "/login" });
    } catch {
      setError("Tidak bisa memperbarui password. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="flex min-h-screen flex-col bg-background px-6 py-12">
      <div className="mx-auto w-full max-w-[430px]">
        <Link
          to="/login"
          aria-label="Back to login"
          className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
        >
          <ArrowLeft className="size-[19px]" strokeWidth={1.9} />
        </Link>
        <form onSubmit={submit} className="mt-10 space-y-6">
          <div>
            <h1 className="font-display text-[22px] font-extrabold tracking-tight">
              Choose a new password
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              Use at least 8 characters. This reset link can only be used once.
            </p>
          </div>
          <FieldGroup>
            <PasswordField
              id="new-password"
              label="New password"
              value={password}
              onValueChange={setPassword}
              autoComplete="new-password"
              minLength={8}
            />
            <PasswordField
              id="confirm-password"
              label="Confirm password"
              value={confirm}
              onValueChange={setConfirm}
              autoComplete="new-password"
            />
          </FieldGroup>
          {error ? (
            <p
              role="alert"
              className="rounded-[14px] bg-destructive/10 px-4 py-3 text-[14px] font-medium text-destructive"
            >
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={busy}
            className="primary-button press flex h-14 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-accent-foreground disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : null} Update password
          </button>
        </form>
      </div>
    </main>
  );
}
