import type { ReactNode } from "react";
import { button, Card, Flash, fmt, input, Pill } from "@/components/ui";
import { api, requireMe, songAccess } from "@/lib/api";
import { uploadSong } from "../../actions";

type MySong = { songId: string; title: string; artist: string; cover: string | null; durationMs: number; hasOriginal: boolean; enabled: boolean; plays: number; createdAt: string };

const AUDIO = "audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a";
const length = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

// Add songs: for song uploaders (set in Users), staff with Karaoke songs, and everyone while Free song upload is on.
// They sign in with their mobile number like everyone else; the API checks access again on every upload.
export default async function AddSongs({ searchParams }: PageProps<"/songs">) {
  await requireMe();
  const sp = await searchParams;
  const access = await songAccess();
  if (!access)
    return (
      <Card title="Add karaoke songs">
        <p className="text-sm text-muted">
          Your account can’t add songs yet. Ask the VoyaLive team to give you song uploading access, then sign in here again with the same mobile number.
        </p>
      </Card>
    );
  const { songs } = await api<{ songs: MySong[] }>("GET", "/song-uploads");

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Add karaoke songs</h1>
        <p className="mt-1 text-sm text-muted">
          Songs you add show in the app’s Karaoke song list right away, for everyone to sing. Each song needs a backing track (the music without vocals) and synced
          lyrics as an .lrc file.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="Add a song">
        <form action={uploadSong} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Title">
            <input name="title" required maxLength={80} className={input} />
          </Field>
          <Field label="Artist">
            <input name="artist" maxLength={80} className={input} />
          </Field>
          <Field label="Length in minutes (optional, e.g. 3.5)">
            <input name="minutes" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" className={input} />
          </Field>
          <Field label="Backing track, no vocals (MP3/M4A, max 30 MB)">
            <input name="track" type="file" required accept={AUDIO} className="text-sm" />
          </Field>
          <Field label="Original with vocals (optional)">
            <input name="original" type="file" accept={AUDIO} className="text-sm" />
          </Field>
          <Field label="Cover picture (JPEG/PNG, optional)">
            <input name="cover" type="file" accept="image/jpeg,image/png" className="text-sm" />
          </Field>
          <Field label="Lyrics file (.lrc)">
            <input name="lyricsFile" type="file" required accept=".lrc,.txt,text/plain" className="text-sm" />
          </Field>
          <div className="flex items-end">
            <button className={button}>Add song</button>
          </div>
        </form>
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-semibold">What’s an .lrc file?</summary>
          <p className="mt-2 text-muted">
            A text file where every lyric line starts with the time it’s sung, so the app can highlight it. Lines look like <code>[00:12.50]Tum hi ho</code> (minutes,
            seconds). Many lyrics sites offer .lrc downloads, or make one with a free LRC maker. For duets, add <code>[A]</code>, <code>[B]</code> or <code>[AB]</code> (both
            sing) right after the time, like <code>[00:12.50][A]text</code>.
          </p>
        </details>
      </Card>

      <section className="overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_10px_30px_-18px_rgb(76_29_149/0.35)]">
        <h2 className="border-b border-line px-4 py-3 font-bold">Songs you added ({songs.length})</h2>
        {!songs.length && <p className="px-4 py-6 text-sm text-muted">None yet. Add your first song above.</p>}
        {songs.map((s) => (
          <div key={s.songId} className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 border-b border-line px-4 py-2 last:border-b-0">
            {s.cover ? <img src={s.cover} alt="" width={40} height={40} className="h-10 w-10 rounded-lg object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-high text-lg" aria-hidden>🎤</span>}
            <span className="min-w-0">
              <span className="block truncate font-semibold">{s.title}</span>
              <span className="block truncate text-xs text-muted">
                {s.artist || "—"} · {length(s.durationMs)} · sung {fmt(s.plays)} times
              </span>
            </span>
            <span className="flex flex-wrap gap-1">
              <Pill tone={s.enabled ? "success" : "muted"}>{s.enabled ? "in the app" : "hidden by staff"}</Pill>
              {s.hasOriginal && <Pill tone="primary">vocals</Pill>}
            </span>
          </div>
        ))}
      </section>
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold">
      {label}
      {children}
    </label>
  );
}
