import { redirect } from "next/navigation";
import { Actions, button, Flash, first, fmt, ghost, Hidden, input, Pill, sm } from "@/components/ui";
import { SongFields } from "@/components/SongFields";
import { api, can, requireMe } from "@/lib/api";
import { createSong, updateSong } from "../../../actions";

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

const length = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

// The karaoke song library: a backing track (no vocals) and LRC lyrics are needed; the original with vocals is
// optional, a cover is needed. Songs show in the app's Karaoke song list at once; Hide takes one out without deleting it. Songs
// users add wait under Waiting (unless Song approval is automatic): Approve shows them, Turn down keeps them hidden.
export default async function Songs({ searchParams }: PageProps<"/admin/songs">) {
  const me = await requireMe();
  if (!can(me, "songs.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { songs } = await api<{ songs: Song[] }>("GET", "/admin/songs");
  const q = first(sp.q).trim().toLowerCase();
  const view = first(sp.view); // "" all, "waiting" for approval, "users" added by users on the Add songs page, "hidden", "untagged" (no genre or voice)
  const VIEWS = { "": () => true, waiting: (s: Song) => s.pending, users: (s: Song) => !!s.uploadedBy, hidden: (s: Song) => !s.enabled && !s.pending, untagged: (s: Song) => !s.genres.length || !s.voice } as Record<string, (s: Song) => boolean>;
  const inView = VIEWS[view] ?? VIEWS[""];
  const shown = songs.filter((s) => inView(s) && (!q || s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)));
  const link = (v: string) => `/admin/songs${v || q ? `?${new URLSearchParams({ ...(v && { view: v }), ...(q && { q }) })}` : ""}`;
  const back = link(view);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Karaoke songs</h1>
          <p className="mt-1 text-sm text-muted">
            Each song needs a backing track (MP3 or M4A, no vocals) and synced lyrics (an .lrc file: lines like <code>[00:12.50]text</code>, optional word times
            like <code>&lt;00:12.80&gt;</code>). A cover picture is needed too; the original with vocals is optional.
          </p>
        </div>
        <form className="flex gap-2" role="search">
          {view && <Hidden name="view" value={view} />}
          <input name="q" defaultValue={q} placeholder="Search songs" aria-label="Search songs" className={`${input} w-56`} />
          <button className={ghost}>Search</button>
        </form>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <nav className="flex flex-wrap gap-2" aria-label="Which songs">
        {[
          ["", `All (${songs.length})`],
          ["waiting", `Waiting (${songs.filter(VIEWS.waiting).length})`],
          ["users", `Added by users (${songs.filter(VIEWS.users).length})`],
          ["hidden", `Hidden (${songs.filter(VIEWS.hidden).length})`],
          ["untagged", `No genre or voice (${songs.filter(VIEWS.untagged).length})`],
        ].map(([v, label]) => (
          <a key={v} href={link(v)} aria-current={view === v ? "page" : undefined} className={`${view === v ? button : ghost} inline-flex items-center`}>
            {label}
          </a>
        ))}
      </nav>

      <details className="w-full rounded-3xl border border-line bg-surface shadow-[0_10px_30px_-18px_rgb(76_29_149/0.35)] open:p-5 [&:not([open])]:w-auto">
        <summary className={`${ghost} inline-flex list-none items-center border-0`}>Add a song</summary>
        <form action={createSong} className="mt-4 border-t border-line pt-5">
          <Hidden name="back" value={back} />
          <SongFields />
          <Actions>
            <button className={button}>Add song</button>
          </Actions>
        </form>
      </details>

      <section className="overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_10px_30px_-18px_rgb(76_29_149/0.35)]">
        <div className="hidden grid-cols-[48px_minmax(0,2fr)_minmax(0,1fr)_70px_70px_140px] gap-3 border-b border-line px-4 py-2 text-xs font-semibold text-muted sm:grid">
          <span />
          <span>Song</span>
          <span>Artist</span>
          <span>Length</span>
          <span>Sung</span>
          <span>Status</span>
        </div>
        {!shown.length && <p className="px-4 py-6 text-sm text-muted">{q ? "No songs match that search." : view ? "No songs here." : "No songs yet. Add the first one above."}</p>}
        {shown.map((s) => (
          <details key={s.songId} className="group border-b border-line last:border-b-0">
            <summary className="grid cursor-pointer list-none grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2 hover:bg-surface-high sm:grid-cols-[48px_minmax(0,2fr)_minmax(0,1fr)_70px_70px_140px]">
              {s.cover ? <img src={s.cover} alt="" width={40} height={40} className="h-10 w-10 rounded-lg object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-high text-lg" aria-hidden>🎤</span>}
              <span className="min-w-0">
                <span className="block truncate font-semibold">{s.title}</span>
                <span className="block truncate text-xs text-muted sm:hidden">{s.artist}</span>
                {s.uploadedBy && <span className="block truncate text-xs text-muted">by {s.uploadedBy.displayName ?? "(no name)"} · ID {s.uploadedBy.publicId}</span>}
              </span>
              <span className="hidden truncate text-sm sm:block">{s.artist || "—"}</span>
              <span className="hidden text-sm sm:block">{length(s.durationMs)}</span>
              <span className="hidden text-sm sm:block">{fmt(s.plays)}</span>
              <span className="flex flex-wrap gap-1">
                {s.pending ? <Pill tone="gold">waiting</Pill> : <Pill tone={s.enabled ? "success" : "muted"}>{s.enabled ? "shown" : "hidden"}</Pill>}
                {s.hasOriginal && <Pill tone="primary">vocals</Pill>}
                {s.voice && <Pill tone="muted">{s.voice}</Pill>}
                {s.genres.map((g) => (
                  <Pill key={g} tone="muted">{g}</Pill>
                ))}
              </span>
            </summary>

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
          </details>
        ))}
      </section>
    </>
  );
}
