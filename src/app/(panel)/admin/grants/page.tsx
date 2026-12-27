import { redirect } from "next/navigation";
import { ArtPreview } from "@/components/ArtPreview";
import { RewardItemsField } from "@/components/EventBuilder";
import { Actions, button, Card, danger, Field, Flash, Hidden, input, ist, Section, sm } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { rewardText, type ItemOption, type RewardItem } from "@/lib/rewards";
import { giveToUser, revokeGrant } from "../../../actions";

type Grant = { id: number; items: RewardItem[]; reason: string; failures: string[]; createdAt: string; userName: string | null; publicId: number; by: string | null; revokedAt: string | null; revokedCoins: number | null };

// Give coins and items to one person without an event (compensation, thanks, a special reward). Needs the Give to user
// switch (the owner has it). Every
// grant needs a reason, is logged below, and the person gets a message in their inbox.
export default async function Grants({ searchParams }: PageProps<"/admin/grants">) {
  const me = await requireMe();
  if (!can(me, "grants.give")) redirect("/dashboard");
  const sp = await searchParams;
  const { grants, items } = await api<{ grants: Grant[]; items: (ItemOption & { enabled: boolean })[] }>("GET", "/admin/grants");
  const usable = items.filter((i) => i.enabled);
  const labels = {
    badges: Object.fromEntries(items.filter((i) => i.kind === "BADGE" || i.kind === "MEDAL").map((i) => [i.id, i])),
    items: Object.fromEntries(items.filter((i) => i.kind !== "BADGE" && i.kind !== "MEDAL").map((i) => [i.id, i])),
  };

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Give to user</h1>
        <p className="mt-1 text-sm text-muted">Coins, gifts for their Bag, frames, profile cards, bubbles, entry effects, seat skins, badges, SVIP or a Special ID for one person, without an event. They get a message in their inbox.</p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="Give" hint="Find them by their 9-digit ID or their Special ID. Items are made in Items.">
        <form action={giveToUser}>
          <Section title="Who and why" description="They get your reason in their inbox.">
            <Field label="User ID" hint="9-digit ID or Special ID">
              <input name="user" required minLength={3} maxLength={20} defaultValue={typeof sp.user === "string" ? sp.user : undefined} placeholder="1234567890 or KING7" className={input} />
            </Field>
            <Field label="Reason">
              <input name="reason" required minLength={3} maxLength={300} placeholder="Sorry for the failed recharge" className={input} />
            </Field>
          </Section>
          <Section title="What to give" description="Add as many lines as you need." cols={1}>
            <RewardItemsField items={usable} />
          </Section>
          <Actions>
            <button className={button}>Give</button>
          </Actions>
        </form>
      </Card>

      <Card title="Given recently" hint="The last 100 grants.">
        {!grants.length ? (
          <p className="text-sm text-muted">Nothing given yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {grants.map((g) => (
              <li key={g.id} className="py-3">
                <p>
                  <b>{g.userName ?? "Someone"}</b> <span className="text-muted">ID {g.publicId}</span>
                </p>
                <p>{rewardText(g.items, labels)}</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {g.items.flatMap((r) => (r.type === "BADGE" || r.type === "ITEM" ? items.filter((x) => x.id === r.id) : [])).map((x, k) => (
                    <ArtPreview key={k} svga={x.svga} svg={x.svg} wide={x.kind === "CARD_DECOR"} label={x.name} />
                  ))}
                </div>
                <p className="text-muted">
                  &ldquo;{g.reason}&rdquo;, by {g.by ?? "staff"}, {ist(g.createdAt)}
                </p>
                {g.failures.length > 0 && <p className="text-danger">Not given: {g.failures.join(", ")}</p>}
                {g.revokedAt ? (
                  <p className="mt-1 font-semibold text-danger">
                    Revoked {ist(g.revokedAt)}
                    {g.revokedCoins !== null && g.items.some((r) => r.type === "COINS") ? ` · ${g.revokedCoins.toLocaleString("en-IN")} coins taken back` : ""}
                  </p>
                ) : (
                  // Two steps, so a stray click doesn't take anything back.
                  <details className="mt-2">
                    <summary className="w-fit cursor-pointer text-xs font-semibold text-muted hover:text-danger">Revoke…</summary>
                    <form action={revokeGrant} className="mt-2 flex flex-wrap items-center gap-3">
                      <Hidden name="grantId" value={String(g.id)} />
                      <span className="text-xs text-muted">Takes back what&apos;s left of the coins, and removes the badges, items, SVIP time and Special ID voucher (or the ID claimed with it).</span>
                      <button className={`${danger} ${sm}`}>Yes, take it back</button>
                    </form>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
