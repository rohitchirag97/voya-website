import { Actions, button, Card, Flash, fmt, Pill } from "@/components/ui";
import { SongFields } from "@/components/SongFields";
import { api, requireMe, songAccess } from "@/lib/api";
import { uploadSong } from "../../actions";

type MySong = { songId: string; title: string; artist: string; cover: string | null; durationMs: number; hasOriginal: boolean; enabled: boolean; pending: boolean; plays: number; createdAt: string };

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
          Songs you add go into the app’s Karaoke song list for everyone to sing, once the VoyaLive team approves them. Each song needs a backing track (the music without vocals) and synced
          lyrics as an .lrc file.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="Add a song">
        <form action={uploadSong}>
          <SongFields />
          <Actions>
            <button className={button}>Add song</button>
          </Actions>
        </form>
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-semibold">What’s an .lrc file?</summary>
          <p className="mt-2 text-muted">
            A text file where every lyric line starts with the time it’s sung, so the app can highlight it. Lines look like <code>[00:12.50]Tum hi ho</code> (minutes,
            seconds). Many lyrics sites offer .lrc downloads. Or make one right here: paste the words in Lyrics › Text, then tap along with the song in Lines and times. For duets, add <code>[A]</code>, <code>[B]</code> or <code>[AB]</code> (both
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
              {s.pending ? <Pill tone="gold">waiting for approval</Pill> : <Pill tone={s.enabled ? "success" : "muted"}>{s.enabled ? "in the app" : "not approved"}</Pill>}
              {s.hasOriginal && <Pill tone="primary">vocals</Pill>}
            </span>
          </div>
        ))}
      </section>
    </>
  );
}
