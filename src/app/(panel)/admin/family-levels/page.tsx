import { redirect } from "next/navigation";
import { Actions, button, Card, Field, fileInput, Flash, Hidden, input, Option, Section } from "@/components/ui";
import { ArtPreview } from "@/components/ArtPreview";
import { RewardItemsField } from "@/components/EventBuilder";
import { api, can, requireMe } from "@/lib/api";
import type { ItemOption, RewardItem } from "@/lib/rewards";
import { updateFamilyLevel } from "../../../actions";

type Level = { level: number; tier: "BRONZE" | "SILVER" | "GOLD" | "PLATINUM"; step: number; minPoints: number; maxMembers: number; maxAdmins: number; maxCoOwners: number; art: string | null; rewards: RewardItem[] };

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
          Points are the coins a family&apos;s members gift this month, so every family starts again on the 1st. Each step sets how many members, co-owners and admins the family can have (people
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
                <li key={l.level} className="rounded-2xl border border-line p-5">
                  <form action={updateFamilyLevel}>
                    <Hidden name="level" value={String(l.level)} />
                    <div className="mb-5 flex items-center gap-3">
                      {l.art ? <ArtPreview svga={l.art} label={`${TIER[tier]} ${ROMAN[l.step - 1]}`} /> : <span className="grid size-12 place-items-center rounded-lg bg-bg text-xs text-muted">No art</span>}
                      <span className="text-lg font-extrabold">
                        {TIER[tier]} {ROMAN[l.step - 1]}
                      </span>
                      <span className="text-xs text-muted">Level {l.level}</span>
                    </div>
                    <Section title="Reaching it" description="Coins its members gifted this month." cols={3}>
                      <Field label="Points needed" hint={l.level === 1 ? "Every family starts here" : "Coins this month"}>
                        <input name="minPoints" required inputMode="numeric" defaultValue={l.minPoints} readOnly={l.level === 1} className={input} />
                      </Field>
                    </Section>
                    <Section title="Limits" description="People already in stay if the level drops." cols={3}>
                      <Field label="Max members">
                        <input name="maxMembers" required inputMode="numeric" defaultValue={l.maxMembers} className={input} />
                      </Field>
                      <Field label="Max co-owners" hint="Named by the owner">
                        <input name="maxCoOwners" required inputMode="numeric" defaultValue={l.maxCoOwners} className={input} />
                      </Field>
                      <Field label="Max admins">
                        <input name="maxAdmins" required inputMode="numeric" defaultValue={l.maxAdmins} className={input} />
                      </Field>
                    </Section>
                    <Section title="Badge" description="SVGA, PNG or WebP. Square, about 400 × 400.">
                      <Field label={l.art ? "Replace badge" : "Badge"} hint={l.art ? "Leave empty to keep the current one." : undefined}>
                        <input name="art" type="file" accept=".svga,image/png,image/webp" className={fileInput} />
                      </Field>
                      {l.art ? <Option name="clearArt" label="Remove the badge" /> : null}
                    </Section>
                    <Section title="Member rewards" description="Each member gets these once a month on reaching it." cols={1}>
                      <RewardItemsField items={usable} initial={l.rewards} />
                    </Section>
                    <Actions>
                      <button className={button}>
                        Save {TIER[tier]} {ROMAN[l.step - 1]}
                      </button>
                    </Actions>
                  </form>
                </li>
              ))}
          </ul>
        </Card>
      ))}
    </>
  );
}
