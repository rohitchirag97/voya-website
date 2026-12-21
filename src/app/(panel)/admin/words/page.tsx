import { redirect } from "next/navigation";
import { Card, danger, Flash, Hidden, ist, Pill, sm, textarea, button } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { addBannedWords, removeBannedWord } from "../../../actions";

type Word = { id: string; word: string; whole: boolean };
type Hit = { id: number; userId: string; displayName: string | null; publicId: number; place: string; text: string; word: string; createdAt: string };
type Top = { word: string; n: number };
type Offender = { userId: string; displayName: string | null; publicId: number; n: number; last: string };
const PLACE: Record<string, string> = { ROOM_CHAT: "Room chat", DM: "Inbox", FAMILY_CHAT: "Family chat", NAME: "Name", BIO: "Bio", ROOM: "Room title/notice", CAPTION: "Post/cover caption", FAMILY_NAME: "Family name" };

// The chat filter (server lib/wordFilter.ts). Spelling tricks are undone before matching: f.u.c.k, f u c k, fuuuck, f4ck,
// $h1t, fancy fonts and look-alike letters all count as the plain word, so only the plain spelling needs adding.
export default async function BannedWords({ searchParams }: PageProps<"/admin/words">) {
  const me = await requireMe();
  if (!can(me, "words.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { words, hits, top, offenders } = await api<{ words: Word[]; hits: Hit[]; top: Top[]; offenders: Offender[] }>("GET", "/admin/words");

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Banned words</h1>
        <p className="mt-1 text-sm text-muted">
          Messages, names, bios, room titles and captions with these words are refused. Add only the plain spelling: dots, spaces, repeated letters, numbers for
          letters (f4ck, $h1t) and fancy fonts are caught automatically. The sender is asked to change it; nobody is muted automatically, so check the
          repeat offenders below.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="Add words" hint="One per line or separated by commas. Hindi in Devanagari works too.">
        <form action={addBannedWords} className="space-y-3">
          <textarea name="words" rows={3} required placeholder={"badword\nanother, third"} className={textarea} />
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="whole" className="mt-1" />
            <span>
              <b>Whole word only.</b> Tick for short words that hide inside normal ones: with &quot;ass&quot; ticked, &quot;class&quot; and &quot;Assam&quot; stay
              allowed. Unticked, the word is caught anywhere, even inside longer words.
            </span>
          </label>
          <button className={button}>Add</button>
        </form>
      </Card>

      <Card title={`The list (${words.length})`} hint="Anywhere: caught inside longer words too. Whole word: only on its own.">
        <div className="flex flex-wrap gap-2">
          {words.map((w) => (
            <form key={w.id} action={removeBannedWord} className="flex items-center gap-1 rounded-xl border border-line px-2 py-1">
              <Hidden name="id" value={w.id} />
              <Hidden name="word" value={w.word} />
              <span className="text-sm font-semibold">{w.word}</span>
              <Pill tone={w.whole ? "primary" : "muted"}>{w.whole ? "whole word" : "anywhere"}</Pill>
              <button className={`${danger} ${sm}`} aria-label={`Remove ${w.word}`}>
                ✕
              </button>
            </form>
          ))}
          {!words.length && <p className="text-sm text-muted">No words yet: nothing is filtered.</p>}
        </div>
      </Card>

      <Card title="Repeat offenders (last 24 hours)" hint="Most caught words per person. Open their profile in Users to warn or ban them.">
        <div className="divide-y divide-line">
          {offenders.map((o) => (
            <div key={o.userId} className="flex flex-wrap items-baseline gap-x-3 py-2 text-sm">
              <span className="w-48 font-semibold">
                {o.displayName ?? "—"} <span className="text-xs text-muted">ID {o.publicId}</span>
              </span>
              <Pill tone={o.n >= 10 ? "danger" : "gold"}>{o.n} caught</Pill>
              <span className="text-xs text-muted">last {ist(o.last)}</span>
            </div>
          ))}
          {!offenders.length && <p className="text-sm text-muted">Nobody in the last 24 hours.</p>}
        </div>
      </Card>

      {top.length > 0 && (
        <Card title="Most caught">
          <div className="flex flex-wrap gap-2">
            {top.map((t) => (
              <Pill key={t.word} tone="danger">
                {t.word} · {t.n}
              </Pill>
            ))}
          </div>
        </Card>
      )}

      <Card title="Latest refused" hint="The last 100. If a normal message keeps getting caught, remove that word or tick it as whole word only.">
        <div className="divide-y divide-line">
          {hits.map((h) => (
            <div key={h.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2 text-sm">
              <span className="w-36 text-xs text-muted">{ist(h.createdAt)}</span>
              <span className="w-40 font-semibold">
                {h.displayName ?? "—"} <span className="text-xs text-muted">ID {h.publicId}</span>
              </span>
              <Pill>{PLACE[h.place] ?? h.place}</Pill>
              <Pill tone="danger">{h.word}</Pill>
              <span className="min-w-60 flex-1 break-words text-muted">{h.text}</span>
            </div>
          ))}
          {!hits.length && <p className="text-sm text-muted">Nothing caught yet.</p>}
        </div>
      </Card>
    </>
  );
}
