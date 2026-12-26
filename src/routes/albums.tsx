import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type CSSProperties } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ChevronRight, Loader2, Plus, Users } from "lucide-react";
import { AppShell, Page, PageHeader } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { FoodSticker } from "@/components/food-sticker";
import { FormSection, TextField } from "@/components/field";
import { FormSheet } from "@/components/sheet";
import { ALBUM_EMOJIS, createAlbumCloud, useAlbums } from "@/lib/albums";
import { toast } from "@/lib/feedback";
import { displayImage } from "@/lib/meals";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/albums")({
  head: () => ({
    meta: [
      { title: "Shared albums | Nomory" },
      { name: "description", content: "Food albums you share with friends and family." },
    ],
  }),
  component: AlbumsPage,
});

function AlbumsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading } = useAlbums();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState(ALBUM_EMOJIS[0]!);
  const [saving, setSaving] = useState(false);

  const create = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const result = await createAlbumCloud({ data: { name: name.trim(), emoji } });
      if (!result.ok || !result.id) throw new Error(result.error);
      await queryClient.invalidateQueries({ queryKey: ["albums"] });
      toast.success("Invite friends and start adding meals.", { title: "Album created" });
      navigate({ to: "/albums/$id", params: { id: result.id } });
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : "Try again.", {
        title: "Album not created",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <Page>
        <PageHeader
          title="Shared albums"
          subtitle="Food memories with your friends, partner or family."
          left={
            <button
              type="button"
              aria-label="Back"
              onClick={() => navigate({ to: "/memories" })}
              className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
            >
              <ArrowLeft className="size-[19px]" strokeWidth={1.9} />
            </button>
          }
        />

        <button
          type="button"
          onClick={() => setCreating(true)}
          aria-haspopup="dialog"
          className="primary-button press flex h-14 w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold text-accent-foreground"
        >
          <Plus className="size-5" strokeWidth={2} />
          New album
        </button>

        <div className="mt-8" aria-live="polite">
          {isLoading ? (
            <div className="grid place-items-center py-10">
              <Loader2 className="size-6 animate-spin text-accent" />
            </div>
          ) : null}
          {data && !data.cloud ? (
            <EmptyState
              kind="profile"
              compact
              title="Albums need cloud sync"
              description="Shared albums live in your Nomory account, so they need a signed-in account with cloud sync on."
            />
          ) : null}
          {data?.cloud && data.albums.length === 0 ? (
            <EmptyState
              kind="albums"
              compact
              title="No shared albums yet"
              description="Create one, send the invite link to a friend, and you’ll both see each other’s meals."
            />
          ) : null}
          <ul className="stagger-in space-y-3">
            {data?.albums.map((album, index) => (
              <li key={album.id} style={{ "--i": index } as CSSProperties}>
                <Link
                  to="/albums/$id"
                  params={{ id: album.id }}
                  className="surface-card press flex items-center gap-4 p-4"
                >
                  <div className="relative grid size-16 shrink-0 place-items-center rounded-[20px] bg-accent-soft text-[30px]">
                    {album.covers[0] ? (
                      <FoodSticker
                        src={displayImage(album.covers[0])}
                        alt=""
                        className="size-16"
                        rounded="rounded-[20px]"
                      />
                    ) : (
                      album.emoji
                    )}
                    {album.covers[0] ? (
                      <span className="absolute -bottom-1.5 -right-1.5 grid size-7 place-items-center rounded-full bg-card text-[15px] shadow-[var(--shadow-pill)]">
                        {album.emoji}
                      </span>
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] font-bold">{album.name}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted-foreground">
                      <Users className="size-3.5" strokeWidth={2} />
                      {album.memberCount} {album.memberCount === 1 ? "member" : "members"} ·{" "}
                      {album.mealCount} {album.mealCount === 1 ? "meal" : "meals"}
                    </p>
                  </div>
                  <ChevronRight className="size-[18px] shrink-0 text-subtle" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Page>

      <FormSheet
        open={creating}
        onClose={() => setCreating(false)}
        title="New album"
        description="You can invite friends right after."
        action={
          <button
            type="button"
            onClick={create}
            disabled={!name.trim() || saving}
            className="primary-button press flex h-14 w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold text-accent-foreground"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : null}
            Create album
          </button>
        }
      >
        <TextField
          label="Album name"
          value={name}
          maxLength={60}
          onValueChange={setName}
          placeholder="Kulineran bareng, Date nights…"
          autoComplete="off"
          clearable
        />
        <FormSection title="Cover">
          <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Album emoji">
            {ALBUM_EMOJIS.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={emoji === option}
                onClick={() => setEmoji(option)}
                className={cn(
                  "press grid size-12 place-items-center rounded-[14px] text-[22px] transition-all duration-200",
                  emoji === option
                    ? "scale-110 bg-card ring-2 ring-foreground"
                    : "bg-card shadow-[var(--shadow-pill)]",
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </FormSection>
      </FormSheet>
    </AppShell>
  );
}
