import { redirect } from "next/navigation";
import { Card, Flash, ghost, Hidden, input, sm } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { setEmoteRule } from "../../../actions";

type Emote = { key: string; label: string; minLevel: number; minSvip: number };
const PACK: Record<string, string> = { lux: "Emotes tab", vip: "Emoji tab" };
const packOf = (key: string) => PACK[key.slice(0, 3)] ?? "Mochi & Tofu, dice, roller, coin";

// Who may send each emote in rooms: a minimum user level and/or SVIP tier (both set: both needed). Empty: everyone.
// Locked emotes still show in the app's picker with a lock; the server refuses them below the requirement.
export default async function Emotes({ searchParams }: PageProps<"/admin/emotes">) {
  const me = await requireMe();
  if (!can(me, "gifts.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { emotes } = await api<{ emotes: Emote[] }>("GET", "/admin/emotes");
  const groups = [...new Set(emotes.map((e) => packOf(e.key)))];

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Emotes</h1>
        <p className="mt-1 text-sm text-muted">
          Set who can send each emote. Leave both boxes empty for everyone. Locked emotes still show in the app with a lock.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />
      {groups.map((g) => (
        <Card key={g} title={g}>
          <div className="flex flex-wrap gap-3 border-b border-line pb-2 text-xs font-semibold text-muted">
            <span className="min-w-40 flex-1">Emote</span>
            <span className="w-28">Min level</span>
            <span className="w-28">Min SVIP</span>
            <span className="w-[3.6rem]" />
          </div>
          <div className="divide-y divide-line">
            {emotes
              .filter((e) => packOf(e.key) === g)
              .map((e) => (
                <form key={e.key} action={setEmoteRule} className="flex flex-wrap items-center gap-3 py-2.5">
                  <Hidden name="emote" value={e.key} />
                  <Hidden name="label" value={e.label} />
                  <span className="min-w-40 flex-1 text-sm font-semibold">{e.label}</span>
                  <input name="minLevel" inputMode="numeric" pattern="[0-9]*" placeholder="Any" defaultValue={e.minLevel || ""} aria-label={`${e.label}: min level`} className={`${input} w-28`} />
                  <input name="minSvip" inputMode="numeric" pattern="[0-9]*" placeholder="Any" defaultValue={e.minSvip || ""} aria-label={`${e.label}: min SVIP`} className={`${input} w-28`} />
                  <button className={`${ghost} ${sm}`}>Save</button>
                </form>
              ))}
          </div>
        </Card>
      ))}
    </>
  );
}
