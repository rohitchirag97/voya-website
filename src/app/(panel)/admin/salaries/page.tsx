import Link from "next/link";
import { redirect } from "next/navigation";
import { button, Card, first, Flash, fmt, ghost, Hidden, Pill } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { inr, usd, usdInr } from "@/lib/money";
import { paySalaries } from "../../../actions";

type Person = { userId: string; displayName: string | null; publicId: number };
type AgencyRef = { agencyId: string; name: string; code: number };
type Sheet = {
  month: string;
  over: boolean;
  run: { startedAt: string; finishedAt: string | null } | null;
  hosts: { user: Person; agency: AgencyRef; sheet: "AUDIO" | "LIVE"; level: number; diamonds: number; micMinutes: number; validDays: number; converted: number; grossPaise: number; payPaise: number; paidIn: "COINS" | "CASH" | "NONE"; coins: number; paid: boolean }[];
  owners: { user: Person; agency: AgencyRef; payPaise: number; leveledHosts: number; belowMinimum: boolean; paid: boolean }[];
  team?: { user: Person; agency: AgencyRef; role: "BD" | "ADMIN" | "SUPER_ADMIN"; giftPaise: number; payPaise: number; paid: boolean }[];
  agencyMinHosts: number;
};
const ROLE = { BD: "BD", ADMIN: "Admin", SUPER_ADMIN: "Super Admin" };
// The rates changed for January 2027 (server/src/lib/salaryLevels.ts); months before it were paid on the old ones.
const ratesOf = (month: string) => (month < "2027-01" ? { BD: 3, ADMIN: 2, SUPER_ADMIN: 1, coins: 20 } : { BD: 2, ADMIN: 1, SUPER_ADMIN: 1, coins: 10 });

const hrs = (m: number) => `${Math.floor(m / 60)}h ${m % 60}m`;
// The month before the current India month, as YYYY-MM.
function lastMonth() {
  const ist = new Date(Date.now() + 5.5 * 3600_000);
  const d = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth() - 1, 1));
  return d.toISOString().slice(0, 7);
}
const shift = (month: string, by: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1 + by, 1)).toISOString().slice(0, 7);
};

// Review a finished month's host salaries and owner bonuses, then pay them once.
export default async function Salaries({ searchParams }: PageProps<"/admin/salaries">) {
  const me = await requireMe();
  const rs = (paise: number) => usd(paise, me.coinsPerDollar); // where the rupees have their own column
  const both = (paise: number) => usdInr(paise, me.coinsPerDollar);
  if (!can(me, "salaries.pay")) redirect("/dashboard");
  const sp = await searchParams;
  const month = /^\d{4}-\d{2}$/.test(first(sp.month)) ? first(sp.month) : lastMonth();
  const s = await api<Sheet>("GET", `/admin/salaries/${month}`);
  const rate = ratesOf(month);
  const toPay = s.hosts.filter((h) => !h.paid);
  const cash = s.hosts.filter((h) => h.paidIn === "CASH").reduce((t, h) => t + h.payPaise, 0) + s.owners.reduce((t, o) => t + o.payPaise, 0) + (s.team ?? []).reduce((t, m) => t + m.payPaise, 0);
  const coins = s.hosts.reduce((t, h) => t + h.coins, 0);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Salaries · {month}</h1>
          <p className="mt-1 text-sm text-muted">
            Each host gets their level&apos;s salary minus what they converted early ({both(500)} per 1,000 diamonds), as cash, or as coins +{rate.coins}% if they chose coins in the app. Owners get 10% of their hosts&apos; full salaries as cash. The owner&apos;s BD, Admin and Super Admin get {rate.BD}%, {rate.ADMIN}% and {rate.SUPER_ADMIN}% of the gift price of what those hosts earned, as cash. The rest of each pool lapses.
          </p>
        </div>
        <nav className="flex gap-2" aria-label="Month">
          <Link href={`/admin/salaries?month=${shift(month, -1)}`} className={`${ghost} flex items-center`}>← {shift(month, -1)}</Link>
          <Link href={`/admin/salaries?month=${shift(month, 1)}`} className={`${ghost} flex items-center`}>{shift(month, 1)} →</Link>
        </nav>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card
        title={s.run?.finishedAt ? "Paid" : !s.over ? "Month not over yet" : toPay.length ? "Ready to pay" : "Nothing to pay"}
        hint={s.run?.finishedAt ? `Paid ${new Date(s.run.finishedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}` : "Check the sheet below first. Paying can't be undone."}
      >
        <p className="text-sm">
          {s.hosts.length} host pools · <b>{rs(cash)}</b> (<b>{inr(cash)}</b>) cash to balances · <b>{fmt(coins)}</b> coins to wallets
        </p>
        {s.over && !s.run?.finishedAt && (
          <form action={paySalaries} className="mt-4">
            <Hidden name="month" value={month} />
            <button className={button}>Pay {month} salaries</button>
          </form>
        )}
      </Card>

      <Card title="Hosts" hint="Biggest month first.">
        {s.hosts.length ? (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-3xl text-sm tabular-nums">
              <thead className="text-left text-xs text-muted">
                <tr>
                  {["Host", "Agency", "Level", "Diamonds", "Mic / live", "Salary", "Converted", "Pays", "In ₹", ""].map((h) => (
                    <th key={h} className="px-5 py-2 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {s.hosts.map((h) => (
                  <tr key={h.user.userId + h.agency.agencyId}>
                    <td className="px-5 py-2.5"><b>{h.user.displayName}</b> <span className="font-mono text-muted">{h.user.publicId}</span></td>
                    <td className="px-5 py-2.5">{h.agency.name}</td>
                    <td className="px-5 py-2.5">{h.level || "–"}{h.sheet === "LIVE" ? <span className="text-muted"> · live</span> : null}</td>
                    <td className="px-5 py-2.5">{fmt(h.diamonds)}</td>
                    <td className="px-5 py-2.5">{hrs(h.micMinutes)}{h.sheet === "LIVE" ? <span className="text-muted"> · {h.validDays} days</span> : null}</td>
                    <td className="px-5 py-2.5">{both(h.grossPaise)}</td>
                    <td className="px-5 py-2.5">{h.converted ? `−${both(h.converted * 0.5)}` : "–"}</td>
                    <td className="px-5 py-2.5 font-semibold">{h.paidIn === "NONE" ? "–" : h.paidIn === "COINS" ? `${fmt(h.coins)} coins` : rs(h.payPaise)}</td>
                    <td className="px-5 py-2.5 font-semibold">{h.paidIn === "CASH" ? inr(h.payPaise) : "–"}</td>
                    <td className="px-5 py-2.5">{h.paid && <Pill tone="success">paid</Pill>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted">No host earned diamonds this month.</p>
        )}
      </Card>

      <Card title="Agency owners" hint={`10% of their hosts' full level salaries. Flagged: fewer than ${s.agencyMinHosts} hosts reached a level this month.`}>
        {s.owners.length ? (
          <ul className="divide-y divide-line text-sm">
            {s.owners.map((o) => (
              <li key={o.agency.agencyId} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="flex-1"><b>{o.user.displayName}</b> · {o.agency.name} <span className="font-mono text-muted">#{o.agency.code}</span></span>
                <span className="text-muted">{o.leveledHosts} hosts at a level</span>
                {o.belowMinimum && <Pill tone="danger">under {s.agencyMinHosts} hosts</Pill>}
                <b className="w-20 text-right tabular-nums">{rs(o.payPaise)}</b>
                <b className="w-24 text-right tabular-nums">{inr(o.payPaise)}</b>
                {o.paid && <Pill tone="success">paid</Pill>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No owner bonuses this month.</p>
        )}
      </Card>

      <Card title="Team commission" hint="The first BD, Admin and Super Admin above each agency owner: a share of the gift price of what that agency's hosts earned. Coin sellers never count, and from January 2027 neither do room rewards.">
        {s.team?.length ? (
          <ul className="divide-y divide-line text-sm">
            {s.team.map((m) => (
              <li key={`${m.role}-${m.user.userId}-${m.agency.agencyId}`} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="flex-1"><b>{m.user.displayName}</b> · {ROLE[m.role]} · {rate[m.role]}% · from {m.agency.name} <span className="font-mono text-muted">#{m.agency.code}</span></span>
                <span className="text-muted">on {both(m.giftPaise)} of gifts</span>
                <b className="w-20 text-right tabular-nums">{rs(m.payPaise)}</b>
                <b className="w-24 text-right tabular-nums">{inr(m.payPaise)}</b>
                {m.paid && <Pill tone="success">paid</Pill>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No team commission this month.</p>
        )}
      </Card>
    </>
  );
}
