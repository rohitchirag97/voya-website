import { redirect } from "next/navigation";
import { Actions, button, Flash, first, ghost, Hidden, Pill, sm } from "@/components/ui";
import { SongFields } from "@/components/SongFields";
import { api, can, requireMe } from "@/lib/api";
import { updateSong } from "../../../../actions";

type Song = {
  songId: string;
  title: string;
  artist: string;
  genres: string[];
  voice: string | null;
  cover: string | null;
  durationMs: number;
  givenDurationMs: number | null;
  hasOriginal: boolean;
  enabled: boolean;
  pending: boolean;
  plays: number;
  track: string;
  original: string | null;
  lyrics: string;
  createdAt: string;
  uploadedBy: { displayName: string | null; publicId: number } | null;
};

// One karaoke song's edit page: its tracks, fields, lyrics editor and show/hide/approve. The list page stays light without these.
export default async function SongPage({ params, searchParams }: PageProps<"/admin/songs/[songId]">) {
  const me = await requireMe();
  if (!can(me, "songs.manage")) redirect("/dashboard");
  const [{ songId }, sp] = await Promise.all([params, searchParams]);
  const s = await api<Song>("GET", `/admin/songs/${encodeURIComponent(songId)}`);
  const list = first(sp.back).startsWith("/admin/songs") ? first(sp.back) : "/admin/songs";
  const back = `/admin/songs/${s.songId}?back=${encodeURIComponent(list)}`;

  return (
    <>
      <a href={list} className="text-sm font-semibold text-primary">← All songs</a>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">{s.title}</h1>
        <span className="text-muted">{s.artist}</span>
        {s.pending ? <Pill tone="gold">waiting</Pill> : <Pill tone={s.enabled ? "success" : "muted"}>{s.enabled ? "shown" : "hidden"}</Pill>}
      </div>
      <Flash ok={sp.ok} error={sp.error} />
      <section className="overflow-hidden rounded-3xl border border-line">
<div className="space-y-4 border-t border-line bg-bg px-4 py-5 sm:px-6">
      {s.uploadedBy && (
        <p className="text-sm text-muted">
          Added by <span className="font-semibold text-ink">{s.uploadedBy.displayName ?? "(no name)"}</span> · ID {s.uploadedBy.publicId}
        </p>
      )}
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Backing track
          <audio controls preload="none" src={s.track} className="h-9" />
        </label>
        {s.original && (
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            Original
            <audio controls preload="none" src={s.original} className="h-9" />
          </label>
        )}
      </div>

      <form action={updateSong} className="rounded-2xl border border-line bg-surface p-5">
        <Hidden name="back" value={back} />
        <Hidden name="songId" value={s.songId} />
        <SongFields song={s} />
        <Actions>
          <button className={ghost}>Save changes</button>
        </Actions>
      </form>

      <div className="flex flex-wrap items-center gap-3">
        {s.pending ? (
          <>
            <form action={updateSong}>
              <Hidden name="back" value={back} />
              <Hidden name="songId" value={s.songId} />
              <Hidden name="enabled" value="true" />
              <button className={`${button} ${sm}`}>Approve: add to the app</button>
            </form>
            <form action={updateSong}>
              <Hidden name="back" value={back} />
              <Hidden name="songId" value={s.songId} />
              <Hidden name="enabled" value="false" />
              <button className={`${ghost} ${sm}`}>Turn down</button>
            </form>
            <span className="text-sm text-muted">Listen to the backing track and check the lyrics first.</span>
          </>
        ) : (
          <form action={updateSong}>
            <Hidden name="back" value={back} />
            <Hidden name="songId" value={s.songId} />
            <Hidden name="enabled" value={String(!s.enabled)} />
            <button className={`${s.enabled ? ghost : button} ${sm}`}>{s.enabled ? "Hide from the song list" : "Show in the song list"}</button>
          </form>
        )}
      </div>

      <details>
        <summary className="cursor-pointer text-sm font-semibold">Lyrics</summary>
        <pre className="mt-2 max-h-72 overflow-auto rounded-xl border border-line bg-surface p-3 text-xs">{s.lyrics}</pre>
      </details>
    </div>
      </section>
    </>
  );
}
