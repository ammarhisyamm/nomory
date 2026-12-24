import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type CSSProperties } from "react";
import { Clock3, MapPin } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { getAuthStatus } from "@/lib/auth";
import { completeGoogleUsername } from "@/lib/auth";
import { NomoryLogo, NomoryMark } from "@/components/nomory-logo";
import { GrainGradient } from "@/components/grain-gradient";
import { PhotoStack } from "@/components/photo-stack";
import { SAMPLE_PHOTOS } from "@/lib/sample-photos";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "Get started with Nomory — Your meals, remembered" },
      {
        name: "description",
        content: "Nomory helps you remember what you eat, one photo at a time.",
      },
      { property: "og:title", content: "Get started with Nomory" },
      {
        property: "og:description",
        content: "Capture meals. Remember what you ate. Look back anytime.",
      },
    ],
  }),
  component: Onboarding,
});

const steps = [
  {
    pill: "Capture",
    visual: "capture",
    title: "Start with a photo.",
    body: "Capture a meal in the moment. No calorie counting or long forms—just a simple food diary.",
  },
  {
    pill: "Remember",
    visual: "remember",
    title: "Your meals find their place.",
    body: "Nomory organizes each meal by date and time, so the details are easy to find later.",
  },
  {
    pill: "Look back",
    visual: "lookback",
    title: "Come back to what mattered.",
    body: "Browse your meals by day or month and revisit the food moments that made your days feel good.",
  },
] as const;

type Visual = (typeof steps)[number]["visual"];

/** Photo-led scene for each step, built from sample food photos. */
function StepVisual({ visual }: { visual: Visual }) {
  if (visual === "capture") {
    return (
      <div className="onboarding-capture" aria-hidden>
        <div
          className="photo-print onboarding-capture-print"
          style={{ "--r": "-3deg" } as CSSProperties}
        >
          <span className="photo-print-image">
            <img src={SAMPLE_PHOTOS[0]} alt="" />
          </span>
          <span className="onboarding-capture-caption">Garden salad</span>
        </div>
        <span className="onboarding-chip onboarding-chip-top">
          <Clock3 className="size-3.5" strokeWidth={2} /> 12:30 · Lunch
        </span>
        <span className="onboarding-chip onboarding-chip-bottom">
          <MapPin className="size-3.5" strokeWidth={2} /> Kopi Tuku
        </span>
      </div>
    );
  }
  if (visual === "remember") {
    return <PhotoStack photos={SAMPLE_PHOTOS} size={112} />;
  }
  const filled = new Map([
    [2, 1],
    [4, 2],
    [5, 3],
    [8, 4],
    [10, 0],
    [11, 1],
    [13, 2],
    [15, 3],
    [17, 4],
    [18, 0],
  ]);
  return (
    <div className="onboarding-calendar" aria-hidden>
      <p className="onboarding-calendar-title">December</p>
      <div className="onboarding-calendar-grid">
        {Array.from({ length: 21 }, (_, day) => {
          const photo = filled.get(day);
          return (
            <span
              key={day}
              className="onboarding-calendar-day"
              style={{ "--i": day } as CSSProperties}
            >
              {photo !== undefined ? <img src={SAMPLE_PHOTOS[photo]} alt="" /> : null}
              <span>{day + 1}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Onboarding() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [index, setIndex] = useState(0);
  const [username, setUsername] = useState("");
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [savingUsername, setSavingUsername] = useState(false);
  const { data: auth } = useQuery({ queryKey: ["auth"], queryFn: getAuthStatus });

  useEffect(() => {
    if (auth && !auth.user) navigate({ to: "/login" });
  }, [auth, navigate]);

  if (!auth?.user) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <NomoryMark className="size-20 animate-pulse text-[64px]" />
      </div>
    );
  }

  const step = steps[index]!;
  const last = index === steps.length - 1;
  const needsUsername = auth.user.provider === "google" && !auth.user.username;
  const saveUsername = async (event: React.FormEvent) => {
    event.preventDefault();
    setUsernameError(null);
    setSavingUsername(true);
    try {
      const result = await completeGoogleUsername({ data: { username } });
      if (!result.ok) {
        setUsernameError(result.error ?? "Username belum bisa disimpan.");
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["auth"] });
    } catch {
      setUsernameError("Username belum bisa disimpan. Coba lagi.");
    } finally {
      setSavingUsername(false);
    }
  };
  const finish = () => {
    localStorage.setItem("nomory.onboarded", "1");
    navigate({ to: "/" });
  };

  return (
    <div className="onboarding-page relative mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col overflow-hidden px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <GrainGradient palette="glow" className="onboarding-glow" />
      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col">
        {needsUsername ? (
          <form onSubmit={saveUsername} className="flex flex-1 flex-col justify-center">
            <NomoryLogo className="text-[35px]" />
            <p className="section-label mt-12">Make it yours</p>
            <h1 className="font-display mt-2 text-[32px] leading-[1.06] font-semibold tracking-tight">
              Choose a username.
            </h1>
            <p className="mt-4 text-[16px] leading-[1.5] text-muted-foreground">
              This is how your diary will appear across your devices.
            </p>
            <label className="mt-8 block text-[14px] font-semibold">
              Username
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="your_nomory"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={20}
                className="input-soft mt-2 h-13 px-4 font-normal"
              />
            </label>
            {usernameError ? (
              <p className="mt-3 text-[13px] font-medium text-destructive">{usernameError}</p>
            ) : null}
            <button
              type="submit"
              disabled={!username.trim() || savingUsername}
              className="primary-button press mt-6 h-14 w-full rounded-full text-[16px] font-semibold text-accent-foreground disabled:opacity-50"
            >
              {savingUsername ? "Saving…" : "Save username"}
            </button>
          </form>
        ) : (
          <>
            <div className="flex items-center justify-center gap-4">
              <NomoryLogo className="text-[28px]" />
            </div>

            <div
              key={step.pill}
              className="onboarding-step flex flex-1 flex-col items-center text-center"
            >
              <div className="onboarding-illustration relative mt-6 grid min-h-[300px] w-full place-items-center">
                <StepVisual visual={step.visual} />
              </div>
              <span className="onboarding-copy mt-4 inline-flex items-center gap-1.5 rounded-full bg-card/70 px-3 py-1.5 text-[12.5px] font-medium text-muted-foreground backdrop-blur">
                {index + 1} of {steps.length} · {step.pill}
              </span>
              <h1 className="onboarding-copy font-display mt-4 text-balance text-[31px] leading-[1.08] font-semibold tracking-tight">
                {step.title}
              </h1>
              <p className="onboarding-copy mt-3 max-w-[22rem] text-[15.5px] leading-[1.5] text-muted-foreground">
                {step.body}
              </p>
            </div>

            <div
              className="mt-6 flex items-center justify-center gap-2"
              role="group"
              aria-label={`Onboarding step ${index + 1} of ${steps.length}`}
            >
              {steps.map((item, itemIndex) => (
                <span
                  key={item.title}
                  aria-hidden="true"
                  className={cn(
                    "rounded-full transition-all",
                    itemIndex === index ? "h-2 w-6 bg-foreground" : "size-2 bg-foreground/15",
                  )}
                />
              ))}
            </div>

            <div className="mt-auto space-y-2 pt-7">
              <button
                type="button"
                onClick={() => (last ? finish() : setIndex(index + 1))}
                className="primary-button press h-14 w-full rounded-full text-[16px] font-semibold text-accent-foreground"
              >
                {last ? "Save my first meal" : "Continue"}
              </button>
              {!last ? (
                <button
                  type="button"
                  onClick={finish}
                  className="press h-12 w-full rounded-full text-[15px] font-medium text-muted-foreground"
                >
                  Skip intro
                </button>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
