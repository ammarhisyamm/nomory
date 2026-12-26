import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Images, Plus, Sparkles, User } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { getAuthStatus } from "@/lib/auth";
import { ADD_MEAL_EVENT, requestAddMeal, type AddMealDetail } from "@/lib/add-meal";
import { PENDING_JOIN_KEY } from "@/lib/albums-shared";
import { NomoryLogo, NomoryMark } from "./nomory-logo";
import { AddMealDrawer } from "./add-meal-drawer";

const destinations = [
  { to: "/", label: "Today", icon: Sparkles },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/memories", label: "Memories", icon: Images },
  { to: "/profile", label: "Profile", icon: User },
] as const;

const mobileDestinations = [
  { to: "/", label: "Home", icon: Sparkles },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/memories", label: "Memories", icon: Images },
  { to: "/profile", label: "Profile", icon: User },
] as const;

// Every route renders its own shell, so the bar remembers where its pill was
// and slides it from there on the next page.
let lastTab = -1;
const MEMORIES_PAGES = ["/recap", "/spending", "/map", "/wishlist", "/albums", "/search"];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { data: auth } = useQuery({ queryKey: ["auth"], queryFn: getAuthStatus });
  const isActive = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));
  const [addMealOpen, setAddMealOpen] = useState(false);
  const [addMealDate, setAddMealDate] = useState<string>();

  useEffect(() => {
    if (auth && !auth.user && pathname !== "/") navigate({ to: "/login" });
  }, [auth, navigate, pathname]);

  // Finish a shared-album invite that was opened before signing in.
  useEffect(() => {
    if (!auth?.user) return;
    const pending = localStorage.getItem(PENDING_JOIN_KEY);
    if (!pending) return;
    localStorage.removeItem(PENDING_JOIN_KEY);
    if (/^[a-zA-Z0-9]{6,32}$/.test(pending))
      navigate({ to: "/join/$code", params: { code: pending } });
  }, [auth, navigate]);

  useEffect(() => {
    const openAddMeal = (event: Event) => {
      setAddMealDate((event as CustomEvent<AddMealDetail>).detail?.date);
      setAddMealOpen(true);
    };
    window.addEventListener(ADD_MEAL_EVENT, openAddMeal);
    return () => window.removeEventListener(ADD_MEAL_EVENT, openAddMeal);
  }, []);

  // Pages inside a section keep its tab lit, so it is clear where you are.
  const ownTab = mobileDestinations.findIndex(({ to }) =>
    to === "/profile"
      ? isActive(to) || pathname.startsWith("/settings")
      : to === "/memories"
        ? isActive(to) || MEMORIES_PAGES.some((page) => pathname.startsWith(page))
        : isActive(to),
  );
  const [openedFrom] = useState(() => (lastTab >= 0 ? lastTab : 2));
  const activeTab = ownTab < 0 && pathname.startsWith("/meal/") ? openedFrom : ownTab;

  // Only recorded on mount: the outgoing page sees the new path too, before it leaves.
  const [mountedTab] = useState(activeTab);
  const [previousTab] = useState(() => (lastTab >= 0 ? lastTab : activeTab));
  useEffect(() => {
    if (mountedTab >= 0) lastTab = mountedTab;
  }, [mountedTab]);

  // /add is a link target for the same popover, over an empty page.
  const isAddRoute = pathname === "/add";
  const addOpen = addMealOpen || isAddRoute;
  const closeAddMeal = () => {
    setAddMealOpen(false);
    if (isAddRoute) void navigate({ to: "/" });
  };

  // Require login before showing any app content (also avoids a flash of
  // another user's cached meals on shared devices).
  if (!auth?.user && pathname !== "/") {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-6 text-center">
        <div>
          <NomoryMark className="mx-auto size-20 animate-pulse text-[64px]" />
          <NomoryLogo className="mt-4 text-[30px]" />
          <p className="mt-2 text-sm text-muted-foreground">Your meals, remembered.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full max-w-full overflow-x-hidden bg-background">
      <div className="relative mx-auto flex w-full min-w-0 max-w-[430px]">
        {/* Desktop rail */}
        <aside className="hidden">
          <div className="mb-8 px-3">
            <NomoryLogo className="text-[26px]" withTagline />
          </div>
          {destinations.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                "press flex h-12 items-center gap-3 rounded-2xl px-4 text-[15px] font-semibold",
                isActive(to)
                  ? "bg-accent-soft text-foreground"
                  : "text-muted-foreground hover:bg-card/60",
              )}
            >
              <Icon
                className={cn("size-[20px]", isActive(to) && "text-accent")}
                strokeWidth={1.9}
              />
              {label}
            </Link>
          ))}
          <button
            type="button"
            onClick={requestAddMeal}
            className="primary-button press mt-5 flex h-12 items-center justify-center gap-2 rounded-2xl text-[15px] font-bold text-accent-foreground"
          >
            <Plus className="size-[19px]" strokeWidth={2.2} />
            Add Meal
          </button>
        </aside>

        <main className="w-full min-w-0 max-w-full flex-1 overflow-x-hidden pb-32">{children}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Primary navigation"
        className="app-nav fixed inset-x-0 bottom-0 z-40 px-5 pb-[max(14px,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto flex max-w-[430px] items-center gap-2.5">
          <div className="relative flex min-h-[64px] min-w-0 flex-1 rounded-[32px] border border-border bg-card p-2 shadow-[var(--shadow-card)]">
            <span
              aria-hidden
              className="nav-indicator"
              data-visible={activeTab >= 0}
              style={
                {
                  "--tab": Math.max(0, activeTab),
                  "--from-tab": Math.max(0, previousTab),
                } as CSSProperties
              }
            />
            {mobileDestinations.map((d, index) => (
              <NavItem key={d.to} {...d} active={index === activeTab} was={index === previousTab} />
            ))}
          </div>
          <button
            type="button"
            onClick={addOpen ? closeAddMeal : requestAddMeal}
            aria-label={addOpen ? "Close add meal" : "Add a meal"}
            aria-expanded={addOpen}
            aria-haspopup="dialog"
            data-sound={addOpen ? "close" : "open"}
            className="add-button press grid size-[64px] shrink-0 touch-manipulation place-items-center rounded-full border border-border bg-card text-foreground shadow-[var(--shadow-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Plus className="size-7" strokeWidth={1.9} />
          </button>
        </div>
      </nav>

      <AddMealDrawer date={addMealDate} open={addOpen} onClose={closeAddMeal} />
    </div>
  );
}

function NavItem({
  to,
  label,
  icon: Icon,
  active,
  was,
}: {
  to: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  /** Was the active tab on the page before, so it gives its width back. */
  was: boolean;
}) {
  return (
    <Link
      to={to}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      data-tab={to}
      data-active={active}
      data-was={was}
      data-sound="tab"
      className={cn(
        "nav-item relative flex min-h-12 min-w-0 touch-manipulation items-center justify-center gap-2 rounded-full text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        active ? "text-foreground" : "text-muted-foreground",
      )}
    >
      <Icon className={cn("size-[21px] shrink-0", active && "text-accent")} strokeWidth={1.9} />
      {active ? <span className="nav-label">{label}</span> : null}
    </Link>
  );
}

export function PageHeader({
  title,
  subtitle,
  left,
  right,
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
  eyebrow?: ReactNode;
}) {
  return (
    <header className="flex min-w-0 items-start justify-between gap-3 pt-8 pb-10">
      <div className="flex min-w-0 flex-1 items-start gap-4">
        {left ? <div className="shrink-0">{left}</div> : null}
        <div className={cn("min-w-0 flex-1", left && "pt-2")}>
          {eyebrow}
          <h1 className="font-display break-words text-[22px] leading-7 font-semibold tracking-tight">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-1 max-w-xl text-[14.5px] leading-6 text-muted-foreground">
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </header>
  );
}

export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full min-w-0 max-w-full overflow-x-hidden px-6 pb-16">{children}</div>
  );
}
