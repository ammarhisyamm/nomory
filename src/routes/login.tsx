import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, TriangleAlert } from "lucide-react";
import { FieldGroup, PasswordField, TextField } from "@/components/field";
import { toast } from "@/lib/feedback";
import { NomoryLogo } from "@/components/nomory-logo";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { getAuthStatus } from "@/lib/auth";
import { getPasswordAuthStatus, signInWithPassword, signUpWithPassword } from "@/lib/password-auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Masuk — Nomory" },
      {
        name: "description",
        content: "Masuk ke Nomory dengan username dan password.",
      },
      { property: "og:title", content: "Masuk — Nomory" },
    ],
  }),
  component: LoginPage,
});

type Mode = "login" | "register";

const MODES: { value: Mode; label: string }[] = [
  { value: "login", label: "Masuk" },
  { value: "register", label: "Daftar" },
];

function LoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [lastName, setLastName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: auth } = useQuery({ queryKey: ["auth"], queryFn: getAuthStatus });
  const { data: pwStatus } = useQuery({
    queryKey: ["password-auth-status"],
    queryFn: getPasswordAuthStatus,
  });

  useEffect(() => {
    if (auth?.user) navigate({ to: "/" });
  }, [auth, navigate]);

  const cloudDown = pwStatus && !pwStatus.available;
  const signupClosed = mode === "register" && pwStatus && !pwStatus.signupOpen;

  /** Same rules as the server — instant, specific feedback before submit. */
  const validateLocal = (): string | null => {
    const u = username.trim();
    if (!u || !password) return "Isi username dan password dulu ya.";
    if (u.length < 3) return "Username minimal 3 karakter.";
    if (u.length > 20) return "Username maksimal 20 karakter.";
    if (!/^[a-zA-Z0-9_]+$/.test(u))
      return "Username hanya boleh huruf, angka, dan underscore (tanpa spasi).";
    if (password.length < 8) return "Password minimal 8 karakter.";
    if (password.length > 128) return "Password maksimal 128 karakter.";
    if (mode === "register" && `${name.trim()} ${lastName.trim()}`.trim().length > 40)
      return "Nama maksimal 40 karakter.";
    return null;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (cloudDown) {
      setError("Login username belum tersedia — database cloud belum disiapkan.");
      return;
    }
    if (signupClosed) {
      setError("Pendaftaran akun baru sedang ditutup. Masuk dengan akun yang sudah ada ya.");
      return;
    }
    const invalid = validateLocal();
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    try {
      const result =
        mode === "login"
          ? await signInWithPassword({ data: { username, password } })
          : await signUpWithPassword({
              data: { username, password, name: `${name.trim()} ${lastName.trim()}`.trim() },
            });
      if (result.ok) {
        await queryClient.invalidateQueries({ queryKey: ["auth"] });
        toast.success(
          mode === "login"
            ? "Selamat datang kembali!"
            : `Akun @${username.trim().toLowerCase()} dibuat. Selamat datang!`,
          { title: mode === "login" ? "Welcome back" : "Account created" },
        );
        navigate({ to: "/" });
      } else {
        setError(result.error ?? "Gagal. Coba lagi.");
      }
    } catch {
      setError("Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background px-6 pt-16 pb-10">
      <div className="mx-auto flex w-full max-w-[430px] flex-1 flex-col">
        <div className="mt-8 flex flex-col items-center text-center">
          <NomoryLogo className="text-[44px]" withTagline />
          <h1 className="font-display mt-6 text-[30px] leading-tight font-extrabold tracking-tight">
            {mode === "login" ? "Welcome back!" : "Join Nomory!"}
          </h1>
          <p className="mt-2 text-[15px] text-muted-foreground">
            {mode === "login"
              ? "Masuk untuk sync makananmu di semua perangkat."
              : "Bikin akun untuk sync makananmu di semua perangkat."}
          </p>
        </div>

        <div className="mt-6">
          <SegmentedTabs
            label="Masuk atau daftar"
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError(null);
            }}
            options={MODES}
          />
        </div>

        {cloudDown ? (
          <div className="surface-card mt-4 flex gap-3 p-5 text-left">
            <TriangleAlert className="size-5 shrink-0 text-accent" strokeWidth={2} />
            <p className="text-[14px] leading-relaxed text-muted-foreground">
              Login username belum tersedia — database cloud belum disiapkan di deployment ini. Coba
              masuk dengan Google lewat halaman Profile, atau hubungi admin.
            </p>
          </div>
        ) : null}

        {signupClosed ? (
          <div className="surface-card mt-4 flex gap-3 p-5 text-left">
            <TriangleAlert className="size-5 shrink-0 text-accent" strokeWidth={2} />
            <p className="text-[14px] leading-relaxed text-muted-foreground">
              Pendaftaran akun baru sedang ditutup. Masuk dengan akun yang sudah ada ya.
            </p>
          </div>
        ) : null}

        <form onSubmit={submit} className="surface-card mt-4 space-y-5 p-6">
          {mode === "register" ? (
            <FieldGroup columns>
              <TextField
                label="Nama depan"
                value={name}
                onValueChange={setName}
                placeholder="Opsional"
                maxLength={30}
                autoComplete="given-name"
              />
              <TextField
                label="Nama belakang"
                value={lastName}
                onValueChange={setLastName}
                placeholder="Opsional"
                maxLength={30}
                autoComplete="family-name"
              />
            </FieldGroup>
          ) : null}

          <FieldGroup>
            <TextField
              id="nomory-username"
              label="Username"
              value={username}
              onValueChange={setUsername}
              placeholder="cth. bunda_hebat"
              maxLength={20}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            <PasswordField
              id="nomory-password"
              label="Password"
              value={password}
              onValueChange={setPassword}
              maxLength={128}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              showLabel="Tampilkan password"
              hideLabel="Sembunyikan password"
              lengthHint="Minimal {n} karakter"
              {...(mode === "register" ? { minLength: 8 } : {})}
            />
          </FieldGroup>

          {mode === "login" ? (
            <div className="-mt-1 text-right">
              <Link
                to="/forgot-password"
                className="text-[13px] font-semibold text-accent underline-offset-4 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
          ) : null}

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
            disabled={busy || Boolean(cloudDown || signupClosed)}
            className="primary-button press flex h-14 w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold text-accent-foreground disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-5 animate-spin" strokeWidth={2.2} /> : null}
            {mode === "login" ? "Masuk" : "Buat akun"}
          </button>
        </form>

        {auth?.googleConfigured ? (
          <>
            <div className="my-4 flex items-center gap-3 text-[12px] font-semibold text-subtle">
              <span className="h-px flex-1 bg-border" />
              <span>atau</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <Link
              to="/auth/google"
              className="surface-card press flex h-14 w-full items-center justify-center gap-3 rounded-[20px] text-[15px] font-semibold"
            >
              <span
                className="grid size-6 place-items-center rounded-full border border-border bg-card text-[15px] font-bold text-[#4285F4]"
                aria-hidden="true"
              >
                G
              </span>
              Continue with Google
            </Link>
          </>
        ) : null}

        <p className="mt-6 text-center text-[13px] leading-relaxed text-subtle">
          Password disimpan sebagai hash aman dan tidak pernah terlihat oleh siapa pun.
        </p>
      </div>
    </div>
  );
}
