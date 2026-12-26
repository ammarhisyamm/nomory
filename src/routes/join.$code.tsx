import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Users } from "lucide-react";
import { NomoryLogo, NomoryMark } from "@/components/nomory-logo";
import { getAuthStatus } from "@/lib/auth";
import { PENDING_JOIN_KEY, joinAlbumCloud, previewInviteCloud } from "@/lib/albums";
import { toast } from "@/lib/feedback";

export const Route = createFileRoute("/join/$code")({
  head: () => ({ meta: [{ title: "Join a shared album | Nomory" }] }),
  component: JoinPage,
});

function JoinPage() {
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: auth } = useQuery({ queryKey: ["auth"], queryFn: getAuthStatus });
  const signedIn = Boolean(auth?.user);
  const [joining, setJoining] = useState(false);
  const validCode = /^[a-zA-Z0-9]{6,32}$/.test(code);
  const { data, isLoading } = useQuery({
    queryKey: ["invite", code],
    queryFn: () => previewInviteCloud({ data: { code } }),
    enabled: signedIn && validCode,
  });

  // Remember the invite so it survives signing in.
  useEffect(() => {
    if (auth && !auth.user && validCode) localStorage.setItem(PENDING_JOIN_KEY, code);
    if (auth?.user) localStorage.removeItem(PENDING_JOIN_KEY);
  }, [auth, code, validCode]);

  useEffect(() => {
    if (data?.preview?.alreadyMember)
      navigate({ to: "/albums/$id", params: { id: data.preview.albumId }, replace: true });
  }, [data, navigate]);

  const join = async () => {
    setJoining(true);
    try {
      const result = await joinAlbumCloud({ data: { code } });
      if (!result.ok || !result.id) throw new Error(result.error);
      await queryClient.invalidateQueries({ queryKey: ["albums"] });
      toast.success("Add your meals so everyone can see them.", { title: "You’re in!" });
      navigate({ to: "/albums/$id", params: { id: result.id } });
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : "Try again.", {
        title: "Couldn’t join",
      });
    } finally {
      setJoining(false);
    }
  };

  const preview = data?.preview ?? null;

  return (
    <div className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-[430px] flex-col">
        <NomoryLogo className="text-[30px]" />
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          {!auth || (signedIn && isLoading) ? (
            <Loader2 className="size-7 animate-spin text-accent" />
          ) : !signedIn ? (
            <div className="enter-card">
              <NomoryMark className="float-soft mx-auto size-24 text-[76px]" />
              <h1 className="mt-6 font-display text-[24px] leading-tight font-extrabold">
                You’re invited to a shared food album
              </h1>
              <p className="mt-3 text-[16px] text-muted-foreground">
                Sign in or create a Nomory account, and we’ll bring you right back here.
              </p>
              <Link
                to="/login"
                className="primary-button press mt-8 inline-flex h-14 items-center justify-center rounded-full px-8 text-[16px] font-bold text-accent-foreground"
              >
                Sign in to join
              </Link>
            </div>
          ) : !preview ? (
            <div className="enter-card">
              <p className="text-[48px]">🥲</p>
              <h1 className="mt-4 font-display text-[24px] font-extrabold">
                This invite link doesn’t work
              </h1>
              <p className="mt-2 text-[15px] text-muted-foreground">
                It may have been reset by the album owner. Ask them for a new link.
              </p>
              <Link
                to="/"
                className="press mt-6 inline-flex h-12 items-center rounded-full bg-muted px-6 font-bold"
              >
                Go home
              </Link>
            </div>
          ) : (
            <div className="enter-card w-full">
              <div className="pop-in mx-auto grid size-28 place-items-center rounded-[34px] bg-accent-soft text-[60px] shadow-[var(--shadow-sticker)]">
                {preview.emoji}
              </div>
              <p className="mt-6 text-[13px] font-bold tracking-[0.14em] text-accent uppercase">
                {preview.ownerName} invited you
              </p>
              <h1 className="mt-1 font-display text-[24px] leading-tight font-extrabold break-words">
                {preview.name}
              </h1>
              <p className="mt-2 inline-flex items-center gap-1.5 text-[14px] text-muted-foreground">
                <Users className="size-4" /> {preview.memberCount}{" "}
                {preview.memberCount === 1 ? "member" : "members"}
              </p>
              <p className="mx-auto mt-4 max-w-xs text-[14px] text-muted-foreground">
                Members see the meals everyone adds. Your other meals stay private.
              </p>
              <button
                type="button"
                onClick={join}
                disabled={joining}
                className="primary-button press mt-8 flex h-14 w-full items-center justify-center gap-2 rounded-full text-[16px] font-bold text-accent-foreground disabled:opacity-60"
              >
                {joining ? <Loader2 className="size-5 animate-spin" /> : null}
                Join album
              </button>
              <Link
                to="/"
                className="mt-3 inline-block text-[14px] font-semibold text-muted-foreground"
              >
                Not now
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
