"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatTime, lrcProblems, parseLrc, readTime, serializeLrc, type Lrc } from "@/lib/lrc";
import { button, ghost, input, sm } from "./ui";

// Synced lyrics, made or fixed by hand: load an .lrc file or paste lyrics, then set each line's time while the backing
// track plays (tap Mark, or Space, as each line starts), or type times in. Sends the result as the form's "lyrics";
// when editing a song, only if something changed. The track is the song's own (`trackUrl`), or the file just picked
// in the form's backing track field.
export function LrcEditor({ initial, trackUrl }: { initial?: string; trackUrl?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [lrc, setLrc] = useState<Lrc>(() => parseLrc(initial ?? ""));
  const [dirty, setDirty] = useState(false);
  const [view, setView] = useState<"lines" | "text">(initial ? "lines" : "text");
  const [text, setText] = useState(() => (initial ? serializeLrc(parseLrc(initial)) : ""));
  const [src, setSrc] = useState(trackUrl ?? "");
  const [now, setNow] = useState(0);
  const [syncAt, setSyncAt] = useState<number | null>(null); // the line the next Mark times
  const { lines } = lrc;

  const update = (next: Lrc) => {
    setLrc(next);
    setDirty(true);
  };
  const setLine = (i: number, patch: Partial<Lrc["lines"][number]>) => update({ ...lrc, lines: lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) });

  // Play along with the backing track picked in this form (before it's uploaded).
  useEffect(() => {
    const field = root.current?.closest("form")?.querySelector<HTMLInputElement>('input[name="track"]');
    if (!field) return;
    let url = "";
    const onPick = () => {
      if (url) URL.revokeObjectURL(url);
      const f = field.files?.[0];
      url = f ? URL.createObjectURL(f) : "";
      setSrc(url || trackUrl || "");
    };
    field.addEventListener("change", onPick);
    return () => {
      field.removeEventListener("change", onPick);
      if (url) URL.revokeObjectURL(url);
    };
  }, [trackUrl]);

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
  const startSync = () => {
    const from = Math.max(0, lines.findIndex((l) => l.t === null));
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
          <button type="button" className={`${ghost} ${sm}`} onClick={() => update({ ...lrc, lines: lines.map((l) => ({ ...l, t: null })) })}>
            Clear all times
          </button>
        )}
      </div>

      {src ? (
        <audio ref={audio} src={src} controls preload="metadata" className="w-full" onTimeUpdate={() => setNow(at())} onSeeked={() => setNow(at())} />
      ) : (
        <p className="text-sm text-muted">Choose the backing track above to play it here while you set the times.</p>
      )}

      {view === "text" ? (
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
                  <button type="button" className={button} onClick={startSync}>
                    Tap to sync
                  </button>
                  <span className="text-xs text-muted">The song plays; tap Mark (or press Space) the moment each line starts.</span>
                </>
              ) : (
                <>
                  <button type="button" className={`${button} min-w-0 flex-1 justify-start`} onClick={mark}>
                    <span className="truncate">Mark line {syncAt + 1}: {lines[syncAt]?.text || "(empty line)"}</span>
                  </button>
                  <button type="button" className={ghost} onClick={() => (setSyncAt(null), audio.current?.pause())}>
                    Stop
                  </button>
                </>
              )}
            </div>
          )}
          {!lines.length && <p className="text-sm text-muted">No lines yet. Load an .lrc file, or paste the lyrics in Text.</p>}
          <ol className="flex flex-col gap-1.5">
            {lines.map((l, i) => (
              <li
                key={i}
                className={`flex flex-wrap items-center gap-1.5 rounded-xl border p-1.5 ${i === syncAt ? "border-primary bg-primary/5" : i === playing ? "border-gold bg-gold/10" : "border-line"}`}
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
                <input value={l.text} onChange={(e) => setLine(i, { text: e.target.value })} aria-label={`Words of line ${i + 1}`} className={`${input} h-8! min-w-40 flex-1 px-2! text-sm`} />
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
            ))}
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
