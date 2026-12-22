import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EventPartBuilder } from "@/components/EventBuilder";
import { Actions, button, Card, danger, Field, fileInput, Flash, ghost, Hidden, input, ist, Option, Pill, Section, textarea } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { rewardText, type ItemOption, type Part, type Prize as RankPrize, type RewardItem } from "@/lib/rewards";
import { approveEventPayouts, removeEventPart, saveEventBasics, saveEventBoard, saveEventTask, uploadEventImage } from "../../../../actions";

type Event = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  published: boolean;
  bannerUrl: string | null;
  roomBannerUrl: string | null;
  bannerHome: boolean;
  bannerRoom: boolean;
  homeTab: "BOTH" | "LIVE" | "ROOMS";
  repeat: "NONE" | "WEEKLY" | "MONTHLY";
  sortOrder: number;
  giftCategoryId: number | null;
  paidOutAt: string | null;
  config: { page: { headerUrl: string | null; color: string; description: string; rules: string }; boards: (Part & { rewards: RankPrize[] })[]; tasks: Part[] };
};
type Options = { items: ItemOption[]; categories: { id: number; name: string }[] };
type Labels = { badges: Record<string, { name: string }>; items: Record<string, { name: string; kind: string }> };
type Prize = { userId: string; why: string; reward: { items: RewardItem[] }; paid: boolean; user: { displayName: string | null; publicId?: number } | null };

const METRIC_NAME: Record<string, string> = {
  GIFTS_SENT: "gifts sent",
  GIFTS_RECEIVED: "gifts received",
  ROOM_GIFTS: "room gift total",
  RECHARGE: "recharge coins",
  GAME_WINS: "game winnings",
  CP_POINTS: "CP points",
  REFERRALS: "friends invited",
};
// datetime-local wants "YYYY-MM-DDTHH:mm" in India time.
const local = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3_600_000).toISOString().slice(0, 16);
// One event: basics and look, banner and header, leaderboards, tasks, a live preview of its page, and its rewards.
export default async function EventEditor({ params, searchParams }: PageProps<"/admin/events/[id]">) {
  const me = await requireMe();
  if (!can(me, "events.manage")) redirect("/dashboard");
  const { id } = await params;
  const sp = await searchParams;
  const [e, options, page, payouts] = await Promise.all([
    api<Event>("GET", `/admin/events/${id}`),
    api<Options>("GET", "/admin/event-options"),
    api<{ phase: string }>("GET", `/events/${id}`),
    api<{ phase: string; prizes: Prize[]; labels: Labels }>("GET", `/admin/events/${id}/payouts`),
  ]);
  // Preview: the real event page with this event's data handed in (no login needed inside the frame).
  const html = await fetch(`${process.env.API_URL}/games/event/index.html`, { cache: "no-store" }).then((r) => r.text()).catch(() => "");
  const preview = html.replace("<head>", `<head><base href="/games/event/"><script>window.VOYA_DATA=${JSON.stringify(page).replace(/</g, "\\u003c")}</script>`);
  const c = e.config;

  return (
    <>
      <div>
        <Link href="/admin/events" className="text-sm font-semibold text-muted hover:text-ink">
          Events
        </Link>
        <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-extrabold">
          {e.title} <Pill tone={page.phase === "live" ? "success" : page.phase === "ended" ? "primary" : page.phase === "upcoming" ? "gold" : "muted"}>{page.phase}</Pill>
        </h1>
        <p className="mt-1 text-sm text-muted">
          {ist(e.startsAt)} to {ist(e.endsAt)}
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <Card title="Basics and page">
            <form action={saveEventBasics}>
              <Hidden name="id" value={e.id} />
              <Section title="Event" description="Its name and page colour.">
                <Field label="Name">
                  <input name="title" required maxLength={60} defaultValue={e.title} className={input} />
                </Field>
                <Field label="Theme colour">
                  <input name="color" type="color" defaultValue={c.page.color} className="h-10 w-20 cursor-pointer rounded-xl border border-line bg-surface p-1" />
                </Field>
              </Section>
              <Section title="Schedule" description="India time. Repeating: the next period starts by itself with fresh scores; each period's rewards wait for approval.">
                <Field label="Starts">
                  <input name="startsAt" type="datetime-local" required defaultValue={local(e.startsAt)} className={input} />
                </Field>
                <Field label="Ends">
                  <input name="endsAt" type="datetime-local" required defaultValue={local(e.endsAt)} className={input} />
                </Field>
                <Field label="Repeat">
                  <select name="repeat" defaultValue={e.repeat} className={input}>
                    <option value="NONE">Never (one-off)</option>
                    <option value="WEEKLY">Every week</option>
                    <option value="MONTHLY">Every month</option>
                  </select>
                </Field>
              </Section>
              <Section title="Page text" description="Shown on the event page." cols={1}>
                <Field label="Description">
                  <textarea name="description" maxLength={2000} rows={3} defaultValue={c.page.description} className={textarea} />
                </Field>
                <Field label="Rules">
                  <textarea name="rules" maxLength={4000} rows={3} defaultValue={c.page.rules} className={textarea} />
                </Field>
              </Section>
              <Section title="Gifts" description="A gift category that shows in the gift box only while the event is live.">
                <Field label="Event gifts">
                  <select name="giftCategoryId" defaultValue={e.giftCategoryId ?? ""} className={input}>
                    <option value="">None</option>
                    {options.categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </Field>
              </Section>
              <Section title="Visibility" description="Publish to show it in the app. Banners appear while it's live.">
                <Field label="Home banner shows on">
                  <select name="homeTab" defaultValue={e.homeTab} className={input}>
                    <option value="BOTH">Live and Rooms tabs</option>
                    <option value="LIVE">Live tab only</option>
                    <option value="ROOMS">Rooms tab only</option>
                  </select>
                </Field>
                <Field label="Banner order" hint="Lower shows first">
                  <input name="sortOrder" inputMode="numeric" pattern="[0-9]+" defaultValue={e.sortOrder} className={input} />
                </Field>
                <Option name="published" label="Published" hint="Shows in the app." defaultChecked={e.published} />
                <Option name="bannerHome" label="Banner on Home" defaultChecked={e.bannerHome} />
                <Option name="bannerRoom" label="Banner in rooms" defaultChecked={e.bannerRoom} />
              </Section>
              <Actions>
                <button className={button}>Save</button>
              </Actions>
            </form>
          </Card>

          <Card
            title="Images"
            hint="PNG, JPEG or WebP up to 2 MB. Banner (home and live lists): wide, about 1080 × 390. Room banner (the round badge inside rooms): square, about 600 × 600, shown as a circle (corners cropped), so keep the picture in the middle. A round PNG/WebP with a clear background works too. Header: about 1080 × 600."
          >
            <div className="grid gap-4 sm:grid-cols-3">
              {(["banner", "room", "header"] as const).map((slot) => {
                const url = slot === "banner" ? e.bannerUrl : slot === "room" ? e.roomBannerUrl : c.page.headerUrl;
                const shape = slot === "room" ? "mx-auto aspect-square w-1/2 rounded-full" : "aspect-[2.8/1] w-full rounded-lg"; // room: round, as in the app
                return (
                  <form key={slot} action={uploadEventImage} className="space-y-2 rounded-xl border border-line p-3">
                    <Hidden name="id" value={e.id} />
                    <Hidden name="slot" value={slot} />
                    <p className="text-[13px] font-semibold">{slot === "banner" ? "Banner (lists)" : slot === "room" ? "Room banner" : "Page header"}</p>
                    {url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- served by the API, not part of the site build
                      <img src={`/${url}`} alt="" className={`${shape} object-cover`} />
                    ) : (
                      <div className={`flex ${shape} items-center justify-center bg-surface-high text-sm text-muted`}>None yet</div>
                    )}
                    <input name="file" type="file" required accept="image/png,image/jpeg,image/webp" className={fileInput} />
                    <button className={`${ghost} w-full`}>Upload</button>
                  </form>
                );
              })}
            </div>
          </Card>

          <Card title="Leaderboards" hint="Live rankings for the event's time only. Build what counts, then drag prizes onto each rank range. Room boards are for show (no prizes).">
            <div className="space-y-3">
              {c.boards.map((b, i) => (
                <details key={b.id} className="rounded-2xl border border-line">
                  <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">
                    {b.title} <span className="font-normal text-muted">({METRIC_NAME[b.metric] ?? b.metric}, top {b.size})</span>
                  </summary>
                  <div className="border-t border-line px-4 py-5">
                    <EventPartBuilder kind="board" eventId={e.id} index={String(i)} initial={b} items={options.items} categories={options.categories} action={saveEventBoard} onRemove={<Remove kind="board" index={i} />} />
                  </div>
                </details>
              ))}
              <details className="rounded-2xl border border-dashed border-line open:border-solid">
                <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-primary-strong">+ Add a leaderboard</summary>
                <div className="border-t border-line px-4 py-5">
                  <EventPartBuilder kind="board" eventId={e.id} index="" items={options.items} categories={options.categories} action={saveEventBoard} />
                </div>
              </details>
            </div>
          </Card>

          <Card title="Tasks" hint="Goals each person can complete. Daily tasks reset every day (India time) and can be rewarded once per day.">
            <div className="space-y-3">
              {c.tasks.map((t, i) => (
                <details key={t.id} className="rounded-2xl border border-line">
                  <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">
                    {t.title} <span className="font-normal text-muted">({rewardText(t.reward?.items ?? [], payouts.labels)})</span>
                  </summary>
                  <div className="border-t border-line px-4 py-5">
                    <EventPartBuilder kind="task" eventId={e.id} index={String(i)} initial={t} items={options.items} categories={options.categories} action={saveEventTask} onRemove={<Remove kind="task" index={i} />} />
                  </div>
                </details>
              ))}
              <details className="rounded-2xl border border-dashed border-line open:border-solid">
                <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-primary-strong">+ Add a task</summary>
                <div className="border-t border-line px-4 py-5">
                  <EventPartBuilder kind="task" eventId={e.id} index="" items={options.items} categories={options.categories} action={saveEventTask} />
                </div>
              </details>
            </div>
          </Card>

          <Card title="Rewards" hint="Once the event ends, check the winners and approve. Each reward is paid once, however often you approve.">
            {!payouts.prizes.length ? (
              <p className="text-sm text-muted">{payouts.phase === "ended" ? "Nobody earned a reward." : "Winners show here as the event runs."}</p>
            ) : (
              <ul className="divide-y divide-line text-sm">
                {payouts.prizes.map((p) => (
                  <li key={`${p.userId}-${p.why}`} className="flex flex-wrap items-center gap-2 py-2">
                    <span className="min-w-0 flex-1">
                      <b>{p.user?.displayName ?? "Someone"}</b> <span className="text-muted">{p.why}</span>
                    </span>
                    <span>{rewardText(p.reward.items, payouts.labels)}</span>
                    <Pill tone={p.paid ? "success" : "gold"}>{p.paid ? "paid" : "to approve"}</Pill>
                  </li>
                ))}
              </ul>
            )}
            {payouts.phase === "ended" && payouts.prizes.some((p) => !p.paid) && can(me, "events.payout") && (
              <form action={approveEventPayouts} className="mt-3">
                <Hidden name="id" value={e.id} />
                <button className={button}>Approve and pay rewards</button>
              </form>
            )}
          </Card>
        </div>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          <p className="mb-2 text-sm font-semibold">Preview (as you see it)</p>
          <iframe title="Event page preview" srcDoc={preview} className="h-[720px] w-full rounded-2xl border border-line bg-bg" />
        </aside>
      </div>
    </>
  );
}

// Sits inside the builder's form (which already carries the event id), so it posts to its own action (formAction).
function Remove({ kind, index }: { kind: "board" | "task"; index: number }) {
  return (
    <>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="removeIndex" value={String(index)} />
      <button formAction={removeEventPart} formNoValidate className={danger}>
        Remove {kind === "task" ? "task" : "leaderboard"}
      </button>
    </>
  );
}
