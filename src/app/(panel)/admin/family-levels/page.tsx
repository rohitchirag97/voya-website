import { redirect } from "next/navigation";
import { button, Card, Flash, Hidden, input } from "@/components/ui";
import { ArtPreview } from "@/components/ArtPreview";
import { RewardItemsField } from "@/components/EventBuilder";
import { api, can, requireMe } from "@/lib/api";
import type { ItemOption, RewardItem } from "@/lib/rewards";
import { updateFamilyLevel } from "../../../actions";

type Level = { level: number; tier: "BRONZE" | "SILVER" | "GOLD" | "PLATINUM"; step: number; minPoints: number; maxMembers: number; maxAdmins: number; art: string | null; rewards: RewardItem[] };

const TIER = { BRONZE: "Bronze", SILVER: "Silver", GOLD: "Gold", PLATINUM: "Platinum" } as const;
const ROMAN = ["I", "II", "III", "IV", "V"];

// Family levels: 4 tiers × 5 steps. A family's level is the highest step its points reach; points = coins its members
// gifted this month (since joining), so it starts again every month. Each step sets the member and admin limits and
// what every member gets on reaching it.
export default async function FamilyLevels({ searchParams }: PageProps<"/admin/family-levels">) {
  const me = await requireMe();
  if (!can(me, "families.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { levels, items } = await api<{ levels: Level[]; items: (ItemOption & { enabled: boolean; forPrize: boolean })[] }>("GET", "/admin/family-levels");
  const usable = items.filter((i) => i.enabled);

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Family levels</h1>
        <p className="mt-1 text-sm text-muted">
          Points are the coins a family&apos;s members gift this month, so every family starts again on the 1st. Each step sets how many members and admins the family can have (people
          already in stay if it drops), its badge, and rewards every member gets once a month on reaching it (people who join later that month get them too).
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      {(Object.keys(TIER) as Level["tier"][]).map((tier) => (
        <Card key={tier} id={tier} title={`${TIER[tier]} family`}>
          <ul className="grid gap-4">
            {levels
              .filter((l) => l.tier === tier)
              .map((l) => (
                <li key={l.level} className="rounded-xl border border-line p-3">
                  <form action={updateFamilyLevel} className="grid gap-3">
                    <Hidden name="level" value={String(l.level)} />
                    <div className="flex items-center gap-3">
                      {l.art ? <ArtPreview svga={l.art} label={`${TIER[tier]} ${ROMAN[l.step - 1]}`} /> : <span className="grid size-12 place-items-center rounded-lg bg-surface text-xs text-muted">No art</span>}
                      <span className="text-lg font-extrabold">
                        {TIER[tier]} {ROMAN[l.step - 1]}
                      </span>
                      <span className="text-xs text-muted">Level {l.level}</span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <label className="grid gap-1 text-sm font-semibold">
                        Points needed (coins this month)
                        <input name="minPoints" required inputMode="numeric" defaultValue={l.minPoints} readOnly={l.level === 1} className={input} />
                      </label>
                      <label className="grid gap-1 text-sm font-semibold">
                        Max members
                        <input name="maxMembers" required inputMode="numeric" defaultValue={l.maxMembers} className={input} />
                      </label>
                      <label className="grid gap-1 text-sm font-semibold">
                        Max admins
                        <input name="maxAdmins" required inputMode="numeric" defaultValue={l.maxAdmins} className={input} />
                      </label>
                    </div>
                    <label className="grid gap-1 text-sm font-semibold">
                      {l.art ? "Replace badge" : "Badge"}: SVGA, PNG or WebP (square, about 400 × 400)
                      <input name="art" type="file" accept=".svga,image/png,image/webp" className="text-sm" />
                    </label>
                    {l.art ? (
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="clearArt" /> Remove the badge
                      </label>
                    ) : null}
                    <div className="grid gap-1 text-sm font-semibold">
                      Member rewards (each member, once a month)
                      <RewardItemsField items={usable} initial={l.rewards} />
                    </div>
                    <div>
                      <button className={button}>Save {TIER[tier]} {ROMAN[l.step - 1]}</button>
                    </div>
                  </form>
                </li>
              ))}
          </ul>
        </Card>
      ))}
    </>
  );
}
