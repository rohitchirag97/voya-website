import { LrcEditor } from "./LrcEditor";
import { Field, fileInput, input, Option, Section } from "./ui";

const AUDIO = "audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a";
const length = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
// Same list and order as the server's GENRES (services/songs.ts): the app's Songs tab sections.
export const GENRES = ["Bollywood", "Romantic", "Sad", "Party", "Old Classics", "Punjabi", "Devotional", "Ghazal", "Indie / Pop", "English", "Regional", "Other"];
export const VOICES = [["male", "Male"], ["female", "Female"], ["duet", "Duet"]] as const;
type Song = { title: string; artist: string; genres?: string[]; voice?: string | null; cover: string | null; durationMs: number; givenDurationMs: number | null; original: string | null; lyrics?: string; track?: string };

// A karaoke song's fields, grouped, for adding (no song) and editing: staff Songs page and the uploaders' Add songs page.
export function SongFields({ song: s }: { song?: Song }) {
  const keep = s ? "Leave empty to keep the current one." : undefined;
  return (
    <>
      <Section title="Song" description="What people see in the song list." cols={3}>
        <Field label="Title">
          <input name="title" required maxLength={80} defaultValue={s?.title} className={input} />
        </Field>
        <Field label="Artist">
          <input name="artist" maxLength={80} defaultValue={s?.artist} className={input} />
        </Field>
        <Field label="Length in minutes" hint={s ? `${s.givenDurationMs ? "Set" : "Guessed from the lyrics"}: ${length(s.durationMs)}` : "Optional, e.g. 3.5"}>
          <input name="minutes" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" defaultValue={s?.givenDurationMs ? (s.givenDurationMs / 60000).toFixed(2) : ""} className={input} />
        </Field>
      </Section>
      <Section title="Genres and voice" description="Pick every genre that fits (up to 5): the app's Songs tab lists the song under each one. Voice: who sings it." cols={4}>
        <input type="hidden" name="tags" value="1" />
        {GENRES.map((g) => (
          <Option key={g} name="genres" value={g} label={g} defaultChecked={s?.genres?.includes(g)} />
        ))}
        <Field label="Voice">
          <select name="voice" defaultValue={s?.voice ?? ""} className={input}>
            <option value="">Not set</option>
            {VOICES.map(([v, label]) => (
              <option key={v} value={v}>{label}</option>
            ))}
          </select>
        </Field>
      </Section>
      <Section title="Audio" description="MP3 or M4A, up to 30 MB each.">
        <Field label={s ? "Replace backing track" : "Backing track"} hint={keep ?? "The music without vocals"}>
          <input name="track" type="file" required={!s} accept={AUDIO} className={fileInput} />
        </Field>
        <Field label={s?.original ? "Replace original" : "Original with vocals"} hint={s?.original ? keep : "Optional"}>
          <input name="original" type="file" accept={AUDIO} className={fileInput} />
        </Field>
      </Section>
      <Section title="Lyrics" description="Load an .lrc file and fix it, or paste the words and tap along with the song to time each line." cols={1}>
        <LrcEditor initial={s?.lyrics} trackUrl={s?.track} originalUrl={s?.original ?? undefined} />
      </Section>
      <Section title="Cover" description="The song's picture in the app's song list.">
        <Field label={s?.cover ? "Replace cover" : "Cover"} hint={s?.cover ? keep : "JPEG or PNG"}>
          <input name="cover" type="file" required={!s?.cover} accept="image/jpeg,image/png" className={fileInput} />
        </Field>
      </Section>
    </>
  );
}
