import { redirect } from "next/navigation";
import { Actions, button, Card, Flash, Hidden } from "@/components/ui";
import { RewardItemsField } from "@/components/EventBuilder";
import { api, can, requireMe } from "@/lib/api";
import type { ItemOption, RewardItem } from "@/lib/rewards";
import { updateCheckinDay } from "../../../actions";

type Day = { day: number; rewards: RewardItem[] };

// New-user check-in: accounts under 14 days old claim one day per day, in order. Skipping a day only waits.
export default async function Checkin({ searchParams }: PageProps<"/admin/checkin">) {
  const me = await requireMe();
  if (!can(me, "events.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { days, items } = await api<{ days: Day[]; items: (ItemOption & { enabled: boolean })[] }>("GET", "/admin/checkin");
  const usable = items.filter((i) => i.enabled);

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">New user check-in</h1>
        <p className="mt-1 text-sm text-muted">
          For accounts under 14 days old. They claim Day 1 to Day 7 in order, one a day (India time); skipping a day doesn&apos;t reset them. The app pops it up when today&apos;s reward is
          waiting. Changes apply to the next claim.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />
      <Card title="Rewards">
        <ul className="grid gap-4">
          {days.map((d) => (
            <li key={d.day} className="rounded-2xl border border-line p-5">
              <form action={updateCheckinDay} className="grid gap-4">
                <Hidden name="day" value={String(d.day)} />
                <span className="text-base font-extrabold">Day {d.day}</span>
                <RewardItemsField items={usable} initial={d.rewards} />
                <Actions>
                  <button className={button}>Save Day {d.day}</button>
                </Actions>
              </form>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
