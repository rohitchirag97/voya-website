import { redirect } from "next/navigation";
import { ArtPreview } from "@/components/ArtPreview";
import { button, Card, Field, fileInput, Flash, ghost, Hidden, sm } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { removeLevelBadge, uploadLevelBadges } from "../../../actions";

type Row = { level: number; art: string; w: number; h: number };
const LEVELS = Array.from({ length: 101 }, (_, i) => i); // 0 (never recharged) to 100

// Level badge art: one SVGA or picture per level, or one per range (each is used from its level up to the next one).
// Levels with nothing covering them keep the app's plain "Lv N" pill. Phones get changes next time the app opens.
export default async function LevelBadges({ searchParams }: PageProps<"/admin/level-badges">) {
  const me = await requireMe();
  if (!can(me, "items.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { badges } = await api<{ badges: Row[] }>("GET", "/admin/level-badges");
  const own = new Map(badges.map((b) => [b.level, b]));
  // The art a level shows: its own, else the nearest lower level's.
  const shown = (level: number) => [...badges].reverse().find((b) => b.level <= level);

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Level badges</h1>
        <p className="mt-1 text-sm text-muted">
          The badge next to everyone&apos;s name. Each design is used from its level up to the next level that has one, so you can upload one for every level from 0 to 100, or one per range (0, 1, 21, 41…). Level 0 is people who never recharged. Hover a design to play it.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="Upload many at once" hint="Choose several files: each goes to the level number in its file name, e.g. Lv12.svga, level_12.png or 12.svga. Replaces what that level had.">
        <form action={uploadLevelBadges} className="flex flex-wrap items-end gap-3">
          <div className="min-w-72 flex-1">
            <Field label="Badge files" hint="Lv12.svga, level_12.png or 12.svga">
              <input name="art" type="file" multiple accept=".svga,image/png,image/webp,image/jpeg" required className={fileInput} />
            </Field>
          </div>
          <button className={`${button} mb-5`}>Upload all</button>
        </form>
      </Card>

      <Card title="Every level" hint="SVGA (up to 25 MB) or PNG/WebP (up to 2 MB). Pill: no design covers that level yet.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {LEVELS.map((level) => {
            const mine = own.get(level);
            const from = shown(level);
            return (
              <div key={level} className="space-y-2 rounded-xl border border-line p-3">
                <div className="flex items-center justify-between text-sm font-bold">
                  <span>Lv {level}</span>
                  {!mine && from ? <span className="text-xs font-semibold text-muted">uses Lv {from.level}</span> : null}
                </div>
                {from ? (
                  <ArtPreview svga={from.art} label={`Level ${level} badge`} />
                ) : (
                  <span className="inline-block rounded-full bg-line px-2 py-0.5 text-xs font-bold text-muted">Lv {level}</span>
                )}
                <form action={uploadLevelBadges} className="flex flex-col gap-1">
                  <Hidden name="level" value={String(level)} />
                  <input name="art" type="file" accept=".svga,image/png,image/webp,image/jpeg" required className={`${fileInput} text-xs file:h-7 file:text-xs`} aria-label={`Badge for level ${level}`} />
                  <button className={`${ghost} ${sm} w-full`}>{mine ? "Replace" : "Add"}</button>
                </form>
                {mine && (
                  <form action={removeLevelBadge}>
                    <Hidden name="level" value={String(level)} />
                    <button className="text-xs font-semibold text-muted hover:text-danger">Remove</button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}
