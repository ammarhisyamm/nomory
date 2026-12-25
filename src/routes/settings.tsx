import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  CircleHelp,
  Database,
  FileLock2,
  KeyRound,
  Loader2,
  LogOut,
  Save,
  Trash2,
  Volume2,
} from "lucide-react";
import { AppShell, Page, PageHeader } from "@/components/app-shell";
import { isSoundOn, playSound, setSoundOn } from "@/lib/sound";
import { ConfirmSheet } from "@/components/sheet";
import { getAuthStatus } from "@/lib/auth";
import { toast } from "@/lib/feedback";
import { useMeals } from "@/lib/meals";
import { signOut, updateProfileName } from "@/lib/password-auth";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings | Nomory" },
      { name: "description", content: "Manage your Nomory account, privacy, and diary." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { meals, clearAll, cloudEnabled } = useMeals();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: auth } = useQuery({ queryKey: ["auth"], queryFn: getAuthStatus });
  const user = auth?.user ?? null;
  const [displayName, setDisplayName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  useEffect(() => {
    if (user?.name) setDisplayName(user.name);
  }, [user?.id, user?.name]);
  const signOutUser = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      const signedOutStatus = await getAuthStatus();
      if (signedOutStatus.user) throw new Error("The server still has an active session.");
      queryClient.setQueryData(["auth"], signedOutStatus);
      toast.success("You’re signed out.", { title: "See you next time" });
      await navigate({ to: "/login", replace: true });
    } catch {
      toast.error("Check your connection and try signing out again.", {
        title: "Couldn’t sign out",
      });
    } finally {
      setSigningOut(false);
    }
  };
  const reset = async () => {
    try {
      await clearAll();
      setClearOpen(false);
      toast.success("Your diary is clear.", { title: "Memories cleared" });
    } catch {
      toast.error("Check your connection and try clearing your diary again.", {
        title: "Memories not cleared",
      });
    }
  };
  const saveName = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user?.username) return;
    if (displayName.trim().length < 2) {
      toast.error("Use at least 2 characters for your display name.", {
        title: "Name is too short",
      });
      return;
    }
    setSavingName(true);
    try {
      const result = await updateProfileName({ data: { name: displayName } });
      if (!result.ok)
        return toast.error(result.error ?? "Try saving your display name again.", {
          title: "Profile not updated",
        });
      await queryClient.invalidateQueries({ queryKey: ["auth"] });
      toast.success("Your display name is updated.", { title: "Profile updated" });
    } catch {
      toast.error("Try saving your display name again.", { title: "Profile not updated" });
    } finally {
      setSavingName(false);
    }
  };
  return (
    <AppShell>
      <Page>
        <PageHeader
          title="Settings"
          subtitle="Your account, privacy and diary."
          left={<BackToProfile />}
        />
        <SettingsGroup title="General">
          {user?.username ? (
            <form onSubmit={saveName} className="space-y-3 p-5">
              <label className="block text-[13px] font-bold" htmlFor="settings-display-name">
                Display name
              </label>
              <input
                id="settings-display-name"
                className="input-soft h-12 px-4 text-[15px] font-normal"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                autoComplete="name"
                maxLength={40}
              />
              <button
                type="submit"
                disabled={savingName}
                className="primary-button press flex h-12 w-full items-center justify-center gap-2 rounded-full text-[14px] font-semibold text-accent-foreground disabled:opacity-60"
              >
                {savingName ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                Save name
              </button>
            </form>
          ) : null}
          <div
            className={`flex items-center gap-4 p-5 ${user?.username ? "border-t border-border/60" : ""}`}
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-bold">
                {user?.username ? `@${user.username}` : (user?.name ?? "Nomory account")}
              </p>
              <p className="mt-1 truncate text-[13px] text-muted-foreground">
                {cloudEnabled ? "Synced across your devices" : "Stored on this device"}
              </p>
            </div>
            <span className="text-[13px] text-muted-foreground">Account</span>
          </div>
        </SettingsGroup>
        <SettingsGroup title="Feel">
          <SoundSetting />
        </SettingsGroup>
        <SettingsGroup title="Account">
          {user?.username ? (
            <SettingsLink
              to="/settings/security"
              icon={KeyRound}
              title="Password & security"
              description="Update the password for this account."
            />
          ) : null}
          <SettingsLink
            to="/settings/privacy-data"
            icon={Database}
            title="Privacy & data"
            description="Sync status, storage, and a copy of your data."
            divided={Boolean(user?.username)}
          />
        </SettingsGroup>
        <SettingsGroup title="Help & legal">
          <SettingsLink
            to="/settings/help"
            icon={CircleHelp}
            title="Help center"
            description="Answers for saving, syncing, and managing memories."
          />
          <SettingsLink
            to="/settings/privacy-policy"
            icon={FileLock2}
            title="Privacy Policy"
            description="How Nomory handles your account and meal data."
            divided
          />
        </SettingsGroup>
        <SettingsGroup title="Danger zone" danger>
          <button
            type="button"
            onClick={() => setClearOpen(true)}
            className="press flex w-full items-center gap-4 p-5 text-left"
          >
            <span className="grid size-7 shrink-0 place-items-center">
              <Trash2 className="size-[19px] text-destructive" strokeWidth={1.6} />
            </span>
            <span className="min-w-0">
              <span className="block text-[16px] font-bold text-destructive">Clear my diary</span>
              <span className="mt-1 block text-[13px] leading-5 text-muted-foreground">
                Permanently removes {meals.length} {meals.length === 1 ? "meal" : "meals"} and their
                photos.
              </span>
            </span>
          </button>
        </SettingsGroup>
        <SettingsGroup title="Session">
          <button
            type="button"
            onClick={signOutUser}
            disabled={signingOut}
            className="press flex w-full items-center gap-4 p-5 text-left"
          >
            <span className="grid size-7 shrink-0 place-items-center">
              <LogOut className="size-[18px]" strokeWidth={1.6} />
            </span>
            <span className="text-[15px] font-semibold">
              {signingOut ? "Signing out…" : "Log out"}
            </span>
          </button>
        </SettingsGroup>
        <ConfirmSheet
          open={clearOpen}
          onClose={() => setClearOpen(false)}
          onConfirm={reset}
          title="Clear your whole diary?"
          description={`${meals.length} ${meals.length === 1 ? "meal" : "meals"} and their photos will be deleted everywhere. This can’t be undone.`}
          confirmLabel="Delete everything"
          busyLabel="Deleting…"
          cancelLabel="Keep my diary"
        />
        {auth === undefined ? (
          <p className="mt-6 flex items-center justify-center gap-2 text-[13px] text-subtle">
            <Loader2 className="size-4 animate-spin" /> Loading account…
          </p>
        ) : null}
      </Page>
    </AppShell>
  );
}

function SoundSetting() {
  // Read after mounting: the server can't know this device's choice.
  const [on, setOn] = useState(true);
  useEffect(() => setOn(isSoundOn()), []);
  const toggle = () => {
    const next = !on;
    setSoundOn(next);
    setOn(next);
    if (next) playSound("success");
  };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      data-sound="none"
      onClick={toggle}
      className="press flex w-full items-center gap-4 p-5 text-left"
    >
      <span className="grid size-7 shrink-0 place-items-center">
        <Volume2 className="size-5" strokeWidth={1.6} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">Sounds & vibration</span>
        <span className="mt-1 block text-[13px] leading-5 text-muted-foreground">
          Quiet clicks and notes as you use the app.
        </span>
      </span>
      <span aria-hidden className="toggle" data-on={on}>
        <span />
      </span>
    </button>
  );
}

function BackToProfile() {
  return (
    <Link
      to="/profile"
      aria-label="Back to profile"
      className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
    >
      <ArrowLeft className="size-[19px]" strokeWidth={1.6} />
    </Link>
  );
}

function SettingsLink({
  to,
  icon: Icon,
  title,
  description,
  divided = false,
}: {
  to:
    "/settings/security" | "/settings/privacy-data" | "/settings/help" | "/settings/privacy-policy";
  icon: typeof KeyRound;
  title: string;
  description: string;
  divided?: boolean;
}) {
  return (
    <Link
      to={to}
      className={`press flex items-center gap-3 p-5 text-left ${divided ? "border-t border-border/60" : ""}`}
    >
      <span className="grid size-7 shrink-0 place-items-center">
        <Icon className="size-5" strokeWidth={1.6} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="mt-1 block text-[13px] leading-5 text-muted-foreground">
          {description}
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.6} />
    </Link>
  );
}

function SettingsGroup({
  title,
  children,
  danger = false,
}: {
  title: string;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <section className="mt-10" aria-label={title}>
      <h2
        className={`mb-3 px-1 text-[14px] font-medium ${danger ? "text-destructive" : "text-muted-foreground"}`}
      >
        {title}
      </h2>
      <div className="surface-card overflow-hidden">{children}</div>
    </section>
  );
}
