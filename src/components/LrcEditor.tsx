"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatTime, lrcProblems, parseLrc, readTime, serializeLrc, singers, withSingers, type Lrc } from "@/lib/lrc";
import { button, ghost, input, sm } from "./ui";

// Synced lyrics, made or fixed by hand: load an .lrc file or paste lyrics, then set each line's time while the backing
// track plays (tap Mark, or Space, as each line starts), or type times in. Sends the result as the form's "lyrics";
// when editing a song, only if something changed. It plays the song's own files (trackUrl / originalUrl), or the
// files just picked in the form, straight from this computer (nothing is uploaded until the form is sent): the backing
// track, or the original with vocals (easier to sync to), at normal or slower speed. Preview shows the lines lighting
// up as in the app.
type Which = "track" | "original";
const SPEEDS = [0.5, 0.75, 1];
const rowTint = (male: boolean, female: boolean) => (male && female ? "border-gold/50 bg-gold/5" : male ? "border-blue-300 bg-blue-500/10" : female ? "border-red-300 bg-red-500/10" : "border-line");
export function LrcEditor({ initial, trackUrl, originalUrl }: { initial?: string; trackUrl?: string; originalUrl?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [lrc, setLrc] = useState<Lrc>(() => parseLrc(initial ?? ""));
  const [dirty, setDirty] = useState(false);
  const [view, setView] = useState<"lines" | "text" | "preview">(initial ? "lines" : "text");
  const [text, setText] = useState(() => (initial ? serializeLrc(parseLrc(initial)) : ""));
  const [files, setFiles] = useState<Record<Which, string>>({ track: trackUrl ?? "", original: originalUrl ?? "" });
  const [which, setWhich] = useState<Which>("track");
  const [speed, setSpeed] = useState(1);
  const resumeAt = useRef<number | null>(null); // switching files carries on from the same moment
  const src = files[which] || files.track || files.original;
  const playingWhich: Which = files[which] ? which : files.track ? "track" : "original";
  const [now, setNow] = useState(0);
  const [syncAt, setSyncAt] = useState<number | null>(null); // the line the next Mark times
  const { lines } = lrc;

  const update = (next: Lrc) => {
    setLrc(next);
    setDirty(true);
  };
  const setLine = (i: number, patch: Partial<Lrc["lines"][number]>) => update({ ...lrc, lines: lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) });

  // Play along with the audio files picked in this form, from this computer, before anything is uploaded.
  useEffect(() => {
    const form = root.current?.closest("form");
    const off: (() => void)[] = [];
    for (const [name, saved] of [["track", trackUrl], ["original", originalUrl]] as const) {
      const field = form?.querySelector<HTMLInputElement>(`input[name="${name}"]`);
      if (!field) continue;
      let url = "";
      const onPick = () => {
        if (url) URL.revokeObjectURL(url);
        const f = field.files?.[0];
        url = f ? URL.createObjectURL(f) : "";
        setFiles((x) => ({ ...x, [name]: url || saved || "" }));
      };
      field.addEventListener("change", onPick);
      off.push(() => {
        field.removeEventListener("change", onPick);
        if (url) URL.revokeObjectURL(url);
      });
    }
    return () => off.forEach((f) => f());
  }, [trackUrl, originalUrl]);
  useEffect(() => {
    if (audio.current) audio.current.playbackRate = speed;
  }, [speed]);
  const pickFile = (w: Which) => {
    if (w === playingWhich) return;
    resumeAt.current = audio.current?.currentTime ?? 0;
    setWhich(w);
  };

  const at = () => Math.round((audio.current?.currentTime ?? 0) * 1000);
  const mark = () => {
    if (syncAt === null) return;
    setLine(syncAt, { t: at() });
    setSyncAt(syncAt + 1 < lines.length ? syncAt + 1 : null);
  };
  // Space marks while syncing (unless typing in a field).
  useEffect(() => {
    if (syncAt === null) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (e.code !== "Space" || tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      mark();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  // Sync from the first line without a time, or from a chosen line (re-tapping lines that already have times).
  const startSync = (at?: number) => {
    const from = at ?? Math.max(0, lines.findIndex((l) => l.t === null));
    setSyncAt(from);
    const a = audio.current;
    if (a) {
      const before = lines.slice(0, from).findLast((l) => l.t !== null);
      a.currentTime = before ? before.t! / 1000 : 0;
      void a.play();
    }
  };
  const playFrom = (ms: number) => {
    const a = audio.current;
    if (!a) return;
    a.currentTime = Math.max(0, ms - 1000) / 1000; // a second of lead-in
    void a.play();
  };

  const playing = useMemo(() => {
    let k = -1;
    lines.forEach((l, i) => l.t !== null && l.t <= now && (k = i));
    return k;
  }, [lines, now]);
  const problems = lrcProblems(lines);
  const out = serializeLrc(lrc);

  const showText = () => {
    setText(out);
    setView("text");
  };

  return (
    <div ref={root} className="col-span-full flex min-w-0 flex-col gap-3">
      <input type="hidden" name="lyrics" value={out} disabled={!dirty} />
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-xl bg-surface-high p-1" role="tablist" aria-label="Lyrics view">
          <button type="button" role="tab" aria-selected={view === "lines"} onClick={() => setView("lines")} className={`${view === "lines" ? button : ghost} ${sm}`}>
            Lines and times
          </button>
          <button type="button" role="tab" aria-selected={view === "text"} onClick={showText} className={`${view === "text" ? button : ghost} ${sm}`}>
            Text
          </button>
          <button type="button" role="tab" aria-selected={view === "preview"} onClick={() => setView("preview")} className={`${view === "preview" ? button : ghost} ${sm}`}>
            Preview
          </button>
        </div>
        <label className={`${ghost} ${sm} inline-flex cursor-pointer items-center`}>
          Load .lrc file
          <input
            type="file"
            accept=".lrc,.txt,text/plain"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const t = await f.text();
              update(parseLrc(t));
              setText(serializeLrc(parseLrc(t)));
              setSyncAt(null);
              e.target.value = "";
            }}
          />
        </label>
        {lines.some((l) => l.t !== null) && (
          <>
            <button type="button" className={`${ghost} ${sm}`} onClick={() => update({ ...lrc, lines: lines.map((l) => ({ ...l, t: null })) })}>
              Clear all times
            </button>
            {/* The whole file early or late (a downloaded .lrc made for another version of the song): move every line. */}
            <span className="flex items-center gap-1 text-xs text-muted">
              Shift all lines
              {[-1000, -100, 100, 1000].map((d) => (
                <button key={d} type="button" className={`${ghost} ${sm}`} aria-label={`All lines ${Math.abs(d) / 1000} seconds ${d < 0 ? "earlier" : "later"}`} onClick={() => update({ ...lrc, lines: lines.map((l) => (l.t === null ? l : { ...l, t: Math.max(0, l.t + d) })) })}>
                  {d < 0 ? "−" : "+"}
                  {Math.abs(d) / 1000}s
                </button>
              ))}
            </span>
          </>
        )}
      </div>

      {src ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface-high/50 p-3">
          <audio
            ref={audio}
            src={src}
            controls
            preload="metadata"
            className="w-full"
            onTimeUpdate={() => setNow(at())}
            onSeeked={() => setNow(at())}
            onLoadedMetadata={(e) => {
              const a = e.currentTarget;
              a.playbackRate = speed;
              if (resumeAt.current !== null) {
                a.currentTime = resumeAt.current;
                resumeAt.current = null;
                void a.play();
              }
            }}
          />
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="font-semibold text-ink">Play:</span>
            {(["track", "original"] as const).map((w) => (
              <button key={w} type="button" disabled={!files[w]} onClick={() => pickFile(w)} aria-pressed={playingWhich === w} className={`${playingWhich === w ? button : ghost} ${sm} disabled:opacity-40`}>
                {w === "track" ? "Backing track" : "Original with vocals"}
              </button>
            ))}
            <span className="ml-2 font-semibold text-ink">Speed:</span>
            {SPEEDS.map((v) => (
              <button key={v} type="button" onClick={() => setSpeed(v)} aria-pressed={speed === v} className={`${speed === v ? button : ghost} ${sm}`}>
                {v}×
              </button>
            ))}
            <span className="basis-full">
              {files.original ? "Syncing is easiest with the original: you hear where each line starts." : "Pick the original with vocals above too, to sync by the singer's voice."} It plays from your
              computer; nothing is uploaded until you add the song.
            </span>
          </div>
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-line p-3 text-sm text-muted">
          Pick the backing track (and the original with vocals, if you have it) above: they play here straight from your computer, so you can listen, set the times and
          check the lyrics before uploading anything.
        </p>
      )}

      {view === "preview" ? (
        <Preview lines={lines} playing={playing} hasAudio={!!src} />
      ) : view === "text" ? (
        <>
          <p className="text-xs text-muted">
            Paste lyrics with or without times, one line per line. Lines without a time get one in Lines and times. Format: <code>[00:12.50]words</code>
          </p>
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              update(parseLrc(e.target.value));
            }}
            rows={14}
            spellCheck={false}
            aria-label="Lyrics as LRC text"
            className={`${input} h-auto! font-mono text-xs leading-relaxed`}
          />
        </>
      ) : (
        <>
          {src && lines.length > 0 && (
            <div className="sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface p-3 shadow-sm">
              {syncAt === null ? (
                <>
                  <button type="button" className={button} onClick={() => startSync()}>
                    Tap to sync
                  </button>
                  <span className="text-xs text-muted">The song plays; tap Mark (or press Space) the moment each line starts. To redo part of it, use Sync from here on a line.</span>
                </>
              ) : (
                <>
                  <button type="button" className={`${button} min-w-0 flex-1 justify-start`} onClick={mark}>
                    <span className="truncate">Mark line {syncAt + 1}: {singers(lines[syncAt]?.text ?? "").words || "(empty line)"}</span>
                  </button>
                  <button type="button" className={ghost} onClick={() => (setSyncAt(null), audio.current?.pause())}>
                    Stop
                  </button>
                </>
              )}
            </div>
          )}
          {!lines.length && <p className="text-sm text-muted">No lines yet. Load an .lrc file, or paste the lyrics in Text.</p>}
          {lines.length > 0 && <p className="text-xs text-muted">Duet? Tick who sings each line: Male shows blue in the app, Female pink, both gold. Leave both empty for a normal song.</p>}
          <ol className="flex flex-col gap-1.5">
            {lines.map((l, i) => {
              const { male, female, words } = singers(l.text);
              return (
              <li
                key={i}
                className={`flex flex-wrap items-center gap-1.5 rounded-xl border p-1.5 ${i === syncAt ? "border-primary bg-primary/5" : i === playing ? "border-gold bg-gold/10" : rowTint(male, female)}`}
              >
                <span className="w-6 text-right text-xs text-muted">{i + 1}</span>
                <input
                  key={`${i}-${l.t}`}
                  defaultValue={l.t === null ? "" : formatTime(l.t)}
                  placeholder="--:--.--"
                  aria-label={`Time of line ${i + 1}`}
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    const t = v ? readTime(v) : null;
                    if (v && t === null) e.target.value = l.t === null ? "" : formatTime(l.t);
                    else if (t !== l.t) setLine(i, { t });
                  }}
                  className={`${input} h-8! w-24! px-2! font-mono text-xs`}
                />
                <input
                  value={words}
                  onChange={(e) => setLine(i, { text: withSingers(e.target.value, male, female) })}
                  aria-label={`Words of line ${i + 1}`}
                  className={`${input} h-8! min-w-40 flex-1 px-2! text-sm`}
                />
                <label className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-2 text-xs font-semibold text-white">
                  <input type="checkbox" checked={male} onChange={(e) => setLine(i, { text: withSingers(words, e.target.checked, female) })} aria-label={`Line ${i + 1}: male`} className="size-4 accent-blue-400" />
                  Male
                </label>
                <label className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-red-600 px-2 text-xs font-semibold text-white">
                  <input type="checkbox" checked={female} onChange={(e) => setLine(i, { text: withSingers(words, male, e.target.checked) })} aria-label={`Line ${i + 1}: female`} className="size-4 accent-red-400" />
                  Female
                </label>
                <span className="flex gap-1">
                  {src && (
                    <button type="button" className={`${ghost} ${sm}`} title="Set to the song's current time" onClick={() => setLine(i, { t: at() })}>
                      ⏱ Now
                    </button>
                  )}
                  {src && l.t !== null && (
                    <button type="button" className={`${ghost} ${sm}`} aria-label={`Play from line ${i + 1}`} onClick={() => playFrom(l.t!)}>
                      ▶
                    </button>
                  )}
                  {src && syncAt === null && (
                    <button type="button" className={`${ghost} ${sm}`} title="Play and tap Space from this line on" onClick={() => startSync(i)}>
                      Sync from here
                    </button>
                  )}
                  {l.t !== null && (
                    <>
                      <button type="button" className={`${ghost} ${sm}`} aria-label="0.1 seconds earlier" onClick={() => setLine(i, { t: Math.max(0, l.t! - 100) })}>
                        −0.1
                      </button>
                      <button type="button" className={`${ghost} ${sm}`} aria-label="0.1 seconds later" onClick={() => setLine(i, { t: l.t! + 100 })}>
                        +0.1
                      </button>
                    </>
                  )}
                  <button type="button" className={`${ghost} ${sm}`} aria-label={`Add a line after line ${i + 1}`} onClick={() => update({ ...lrc, lines: [...lines.slice(0, i + 1), { t: null, text: "" }, ...lines.slice(i + 1)] })}>
                    +
                  </button>
                  <button type="button" className={`${ghost} ${sm}`} aria-label={`Delete line ${i + 1}`} onClick={() => update({ ...lrc, lines: lines.filter((_, j) => j !== i) })}>
                    ✕
                  </button>
                </span>
              </li>
              );
            })}
          </ol>
          <button type="button" className={`${ghost} ${sm} self-start`} onClick={() => update({ ...lrc, lines: [...lines, { t: null, text: "" }] })}>
            + Add a line
          </button>
        </>
      )}

      {dirty && problems.length > 0 && (
        <ul className="list-disc rounded-xl bg-gold/10 py-2 pr-3 pl-7 text-sm text-[#b45309]">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

// The lyrics as the app shows them while the song plays: the line being sung big and lit, a little before and after.
function Preview({ lines, playing, hasAudio }: { lines: Lrc["lines"]; playing: number; hasAudio: boolean }) {
  const timed = lines.filter((l) => l.t !== null);
  const k = playing < 0 ? -1 : timed.indexOf(lines[playing]!);
  const show = [-2, -1, 0, 1, 2].map((d) => ({ d, line: timed[k + d] ?? (k + d === 0 && k < 0 ? timed[0] : undefined) }));
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-2xl bg-[#1b1033] px-4 py-8 text-center" aria-live="polite">
      {!timed.length ? (
        <p className="text-sm text-white/60">Give the lines times first, then play the song here to check them.</p>
      ) : (
        show.map(({ d, line }) => {
          const { male, female, words } = singers(line?.text ?? "");
          const lit = male === female ? "text-[#FFC94D]" : male ? "text-[#5CC8FF]" : "text-[#FF7AB6]"; // the app's part colours
          return (
          <p key={d} className={d === 0 && k >= 0 ? `text-xl font-extrabold ${lit}` : `text-sm font-semibold ${Math.abs(d) === 1 ? "text-white/75" : "text-white/40"}`}>
            {line ? words || "♪" : "\u00a0"}
          </p>
          );
        })
      )}
      {timed.length > 0 && !hasAudio && <p className="mt-2 text-xs text-white/50">Pick the backing track above to play along.</p>}
    </div>
  );
}
