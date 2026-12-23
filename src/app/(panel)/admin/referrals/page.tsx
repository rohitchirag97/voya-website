import { redirect } from "next/navigation";
import { button, Card, Field, Flash, input } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { saveReferralSettings } from "../../../actions";

type Person = { userId: string; displayName: string | null; publicId: number } | null;
type Row = { inviter: Person; invitee: Person; counted: boolean; reason: string | null; deviceId: string | null; inviteeCoins: number; inviterCoins: number; createdAt: string };
type Data = {
  settings: { enabled: boolean; inviteeCoins: number; inviterCoins: number; joinCoins: number };
  totals: { joined: number; counted: number; inviteeCoins: number; inviterCoins: number };
  rows: Row[];
};

const REASON: Record<string, string> = {
  SAME_DEVICE: "Same phone as an earlier referral",
  INVITER_DEVICE: "The inviter's own phone",
  NO_DEVICE: "Phone not identified",
};
const who = (p: Person) => (p ? `${p.displayName ?? "No name"} (${p.publicId})` : "Deleted user");
const fmt = (n: number) => Number(n).toLocaleString("en-IN");

// Referrals: a new user enters a friend's invite code while setting up their profile. Rewards are set here; the
// "Friends invited" board in Events ranks inviters. Needs the Events switch.
export default async function Referrals({ searchParams }: PageProps<"/admin/referrals">) {
  const me = await requireMe();
  if (!can(me, "events.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { settings: s, totals: t, rows } = await api<Data>("GET", "/admin/referrals");

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Referrals</h1>
        <p className="mt-1 text-sm text-muted">
          Every user has their own random 6-character invite code (Invite friends in the app). A new user who enters it while setting up their profile gets the new-user coins at once, and the inviter gets theirs. One reward per phone: a second account on the same phone, or one on the inviter&apos;s own phone, can&apos;t use a code at all (no coins for anyone, and it doesn&apos;t count in events). To rank inviters, add a board with &ldquo;Friends invited&rdquo; in Events.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="Rewards">
        <form action={saveReferralSettings} className="grid gap-4 sm:grid-cols-2">
          <Field label="New user gets (coins)">
            <input name="inviteeCoins" defaultValue={s.inviteeCoins} inputMode="numeric" className={input} />
          </Field>
          <Field label="Inviter gets per friend (coins)" hint={s.inviterCoins === 0 ? "Not set yet: inviters get nothing" : undefined}>
            <input name="inviterCoins" defaultValue={s.inviterCoins} inputMode="numeric" className={input} />
          </Field>
          <Field label="Joining bonus without a code (coins)" hint="One per phone, and not on a phone that already got an invite reward">
            <input name="joinCoins" defaultValue={s.joinCoins} inputMode="numeric" className={input} />
          </Field>
          <Field label="Invite codes">
            <label className="flex h-10 items-center gap-2 text-sm font-semibold">
              <input type="checkbox" name="enabled" defaultChecked={s.enabled} className="h-4 w-4 accent-primary-strong" /> Accept invite codes
            </label>
          </Field>
          <div className="sm:col-span-2">
            <button className={button}>Save</button>
          </div>
        </form>
      </Card>

      <Card title="Totals">
        <div className="grid gap-4 text-sm sm:grid-cols-4">
          <p><span className="block text-2xl font-extrabold">{fmt(t.joined)}</span>joined with a code</p>
          <p><span className="block text-2xl font-extrabold">{fmt(t.counted)}</span>counted for the inviter</p>
          <p><span className="block text-2xl font-extrabold">{fmt(t.inviteeCoins)}</span>coins to new users</p>
          <p><span className="block text-2xl font-extrabold">{fmt(t.inviterCoins)}</span>coins to inviters</p>
        </div>
      </Card>

      <Card title="Latest 200">
        {rows.length === 0 ? (
          <p className="text-sm text-muted">Nobody has joined with an invite code yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted">
                <tr>
                  <th className="py-2 pr-4">When</th>
                  <th className="py-2 pr-4">Inviter</th>
                  <th className="py-2 pr-4">New user</th>
                  <th className="py-2 pr-4">Counted</th>
                  <th className="py-2 pr-4">Coins (new user / inviter)</th>
                  <th className="py-2">Phone ID</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="py-2 pr-4 whitespace-nowrap">{new Date(r.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</td>
                    <td className="py-2 pr-4">{who(r.inviter)}</td>
                    <td className="py-2 pr-4">{who(r.invitee)}</td>
                    <td className="py-2 pr-4">{r.counted ? <span className="font-semibold text-success">Yes</span> : <span className="text-danger">No: {REASON[r.reason ?? ""] ?? r.reason}</span>}</td>
                    <td className="py-2 pr-4">{fmt(r.inviteeCoins)} / {fmt(r.inviterCoins)}</td>
                    <td className="py-2 font-mono text-xs text-muted">{r.deviceId ?? "none"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
