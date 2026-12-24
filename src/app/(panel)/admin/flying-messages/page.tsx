import { redirect } from "next/navigation";
import { button, Card, Flash, fmt, input } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { saveFlyingMessage } from "../../../actions";

type Settings = { price: number; freeByLevel: { minLevel: number; perDay: number }[]; freeBySvip: { minSvip: number; perDay: number }[] };
const LEVEL_ROWS = 8;

// Flying messages in rooms and lives: what one costs, and how many a day are free by user level or SVIP tier.
// A user gets the best rule that fits them (rules don't add up); after those, each one costs the price.
export default async function FlyingMessages({ searchParams }: PageProps<"/admin/flying-messages">) {
  const me = await requireMe();
  if (!can(me, "gifts.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const s = await api<Settings>("GET", "/admin/flying-message");
  const levels = [...s.freeByLevel, ...Array(Math.max(0, LEVEL_ROWS - s.freeByLevel.length)).fill(null)].slice(0, LEVEL_ROWS);
  const svipFree = (t: number) => s.freeBySvip.find((r) => r.minSvip === t)?.perDay;

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Flying messages</h1>
        <p className="mt-1 text-sm text-muted">
          A chat message that flies across everyone&apos;s screen in a room or live. Free ones are used first each day (from midnight India time), then each one costs the price. Someone who fits several rules gets the biggest one; they don&apos;t add up.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />
      <form action={saveFlyingMessage} className="contents">
        <Card title="Price" hint={`Now ${fmt(s.price)} coins each`}>
          <label className="flex max-w-xs flex-col gap-1 text-sm font-semibold">
            Coins per flying message
            <input name="price" required inputMode="numeric" pattern="[0-9]*" defaultValue={s.price} className={input} />
          </label>
        </Card>
        <Card title="Free per day by user level" hint="From this level up. Leave a row empty to skip it.">
          <div className="flex gap-3 text-xs font-semibold text-muted">
            <span className="w-32">From level</span>
            <span className="w-32">Free a day</span>
          </div>
          {levels.map((r, i) => (
            <div key={i} className="flex gap-3">
              <input name={`lv${i}`} inputMode="numeric" pattern="[0-9]*" placeholder="Level" defaultValue={r?.minLevel ?? ""} aria-label={`Rule ${i + 1}: from level`} className={`${input} w-32`} />
              <input name={`lvFree${i}`} inputMode="numeric" pattern="[0-9]*" placeholder="Free" defaultValue={r?.perDay ?? ""} aria-label={`Rule ${i + 1}: free a day`} className={`${input} w-32`} />
            </div>
          ))}
        </Card>
        <Card title="Free per day by SVIP" hint="From this SVIP tier up. Empty: none from SVIP.">
          <div className="grid max-w-xl grid-cols-3 gap-3">
            {Array.from({ length: 9 }, (_, i) => i + 1).map((t) => (
              <label key={t} className="flex flex-col gap-1 text-sm font-semibold">
                SVIP{t}
                <input name={`svip${t}`} inputMode="numeric" pattern="[0-9]*" placeholder="0" defaultValue={svipFree(t) ?? ""} className={input} />
              </label>
            ))}
          </div>
        </Card>
        <div>
          <button className={button}>Save</button>
        </div>
      </form>
    </>
  );
}
