// LRC lyrics for the song editor: lines of "[mm:ss.xx]text". Tag lines like [ar:Artist] are kept as they are; a line
// with several times ("[00:10.00][01:20.00]chorus") becomes one line per time; a line without a time stays, untimed.
// The text after the time is kept exactly (duet marks like [A], word times like <00:12.80>).

export type LrcLine = { t: number | null; text: string }; // t in ms
export type Lrc = { tags: string[]; lines: LrcLine[] };

const TIME = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/y;
const TAG = /^\[[a-z#]+:[^\]]*\]$/i;

export function parseLrc(text: string): Lrc {
  const tags: string[] = [];
  const lines: LrcLine[] = [];
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (TAG.test(line)) {
      tags.push(line);
      continue;
    }
    const times: number[] = [];
    let at = 0;
    TIME.lastIndex = 0;
    for (let m = TIME.exec(line); m; m = TIME.exec(line)) {
      const frac = m[3] ? Number(m[3].padEnd(3, "0").slice(0, 3)) : 0;
      times.push(Number(m[1]) * 60_000 + Number(m[2]) * 1000 + frac);
      at = TIME.lastIndex;
    }
    const rest = line.slice(at).trim();
    if (!times.length) lines.push({ t: null, text: line });
    else for (const t of times) lines.push({ t, text: rest });
  }
  // Several times on one line are listed out of order: put every timed line in time order, untimed ones where they were.
  const timed = lines.filter((l) => l.t !== null).sort((a, b) => a.t! - b.t!);
  let i = 0;
  return { tags, lines: lines.map((l) => (l.t === null ? l : timed[i++]!)) };
}

export const formatTime = (ms: number) => {
  const cs = Math.round(Math.max(0, ms) / 10);
  return `${String(Math.floor(cs / 6000)).padStart(2, "0")}:${String(Math.floor(cs / 100) % 60).padStart(2, "0")}.${String(cs % 100).padStart(2, "0")}`;
};

// "1:02.5", "01:02.50" or "62.5" (seconds) to ms; null when it isn't a time.
export function readTime(s: string): number | null {
  const m = /^\s*(?:(\d{1,3}):)?(\d{1,4})(?:[.,](\d{1,3}))?\s*$/.exec(s);
  if (!m) return null;
  return Number(m[1] ?? 0) * 60_000 + Number(m[2]) * 1000 + (m[3] ? Number(m[3].padEnd(3, "0").slice(0, 3)) : 0);
}

export const serializeLrc = ({ tags, lines }: Lrc) =>
  [...tags, ...lines.map((l) => (l.t === null ? l.text : `[${formatTime(l.t)}]${l.text}`))].join("\n") + "\n";

// Who sings a line, kept as the mark the app colours it by: [A] female (pink), [B] male (blue), [AB] both (gold).
const PART = /^\s*\[(AB|A|B)\]/;
export const singers = (text: string) => {
  const p = PART.exec(text)?.[1] ?? "";
  return { male: p.includes("B"), female: p.includes("A"), words: text.replace(PART, "") };
};
export const withSingers = (words: string, male: boolean, female: boolean) => (male || female ? `[${female ? "A" : ""}${male ? "B" : ""}]${words}` : words);

// What to fix before saving: the app needs at least two timed lines, in order.
export function lrcProblems(lines: LrcLine[]) {
  const timed = lines.filter((l) => l.t !== null);
  const problems: string[] = [];
  if (timed.length < 2) problems.push("Give at least two lines a time.");
  const untimed = lines.length - timed.length;
  if (untimed) problems.push(`${untimed} line${untimed > 1 ? "s have" : " has"} no time yet and won't show in the app.`);
  const back = timed.findIndex((l, i) => i > 0 && l.t! < timed[i - 1]!.t!);
  if (back > 0) problems.push(`Times go backwards at "${timed[back]!.text || "(empty line)"}".`);
  return problems;
}
