import type { Metadata } from "next";
import Link from "next/link";
import { getPolicy, num, dollars } from "@/lib/salary";
import { Calculator } from "./Calculator";

export const metadata: Metadata = {
  title: "Host salary levels – VoyaLive",
  description: "VoyaLive's monthly host salary levels: diamond and mic-hour targets, agency bonus, room rewards, and a salary calculator.",
};

// Rendered on each visit from the API's salary policy, so it always matches what the app pays (and the build never
// depends on the API being up).
export const dynamic = "force-dynamic";

// Public page for hosts and agency owners.
export default async function Salary() {
  const p = await getPolicy();
  const agencyPct = Math.round(p.agencyShare * 100);
  const bonusPct = Math.round(p.coinBonus * 100);
  const perGift = p.diamondSharePercent; // diamonds per 100 coins
  // Salary as a share of the gifts that reach each level's target.
  const shares = p.levels.map((l) => Math.round((l.salary / ((l.diamonds / perGift) * 100 * p.rupeesPerCoin)) * 100));
  const firstNoMic = p.levels.find((l) => !l.hours)?.level;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-3">
        <Link href="/" className="text-sm font-semibold text-muted hover:text-ink">
          ← VoyaLive
        </Link>
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">Hosts &amp; agencies · Monthly policy</p>
        <h1 className="text-balance text-4xl font-extrabold tracking-tight sm:text-5xl">
          <span className="bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">VoyaLive</span> host salary levels
        </h1>
        <p className="max-w-2xl text-muted">
          Hosts earn diamonds from every gift they receive. At the end of each month their diamonds decide their level, and each level pays a fixed salary, as cash or as
          coins with {bonusPct}% extra. Agency owners earn {agencyPct}% of every host&apos;s salary, and room owners get 10% of the gifts sent in their room every week.
        </p>
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-extrabold">How hosts earn</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Step big="10,000 coins" small="gifted to a host" />
          <Step big={`${num(perGift * 100)} diamonds`} small="credited to the host instantly" />
          <Step big={`${Math.min(...shares)}–${Math.max(...shares)}%`} small="of the gift value is the host's salary at each level's target" />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-extrabold">Salary levels: audio agencies</h2>
        <p className="max-w-2xl text-muted">
          A host reaches a level with its diamonds and is paid that level&apos;s fixed salary. If the level&apos;s mic hours aren&apos;t completed in the same month, {Math.round(p.mic.missedShare * 100)}% of the salary is paid. Diamonds earned above the level&apos;s target are not paid
          until the next level is reached.
        </p>
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-190 border-collapse text-right tabular-nums">
            <thead>
              <tr className="border-b border-line text-xs font-bold uppercase tracking-wide text-muted">
                <th scope="col" className="px-4 py-3 text-left">Level</th>
                <th scope="col" className="px-4 py-3">Diamonds / month</th>
                <th scope="col" className="px-4 py-3">Mic hours</th>
                <th scope="col" className="px-4 py-3">Host salary</th>
                <th scope="col" className="px-4 py-3">Or as coins (+{bonusPct}%)</th>
                <th scope="col" className="px-4 py-3">Agency bonus ({agencyPct}%)</th>
              </tr>
            </thead>
            <tbody>
              {p.levels.map((l) => (
                <tr key={l.level} className="whitespace-nowrap border-t border-line first:border-t-0">
                  <td className="px-4 py-2.5 text-left text-base font-extrabold">{l.level}</td>
                  <td className="px-4 py-2.5">{num(l.diamonds)}</td>
                  <td className="px-4 py-2.5">{l.hours ? `${l.hours} h` : "Not needed"}</td>
                  <td className="px-4 py-2.5 font-bold">{dollars(p, l.salary)}</td>
                  <td className="px-4 py-2.5 text-gold">{num((l.salary / p.rupeesPerCoin) * (1 + p.coinBonus))}</td>
                  <td className="px-4 py-2.5">{dollars(p, l.salary * p.agencyShare)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted">
          Hosts choose in the app how they take their salary: cash you can withdraw to your bank account, or coins worth {bonusPct}% more ({dollars(p, 1000 * p.rupeesPerCoin)} per 1,000 coins).
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-extrabold">Salary levels: live agencies</h2>
        <p className="max-w-2xl text-muted">
          Hosts of a live agency are paid on this sheet. Only gifts received while live-streaming count; gifts in voice rooms become ordinary diamonds. A level needs its diamonds, live
          hours and valid days (a day with at least {p.live.validDayMinutes / 60} hour live) in the same month. Live time counts only with the camera on, muted or not,
          and each stay must be at least {p.live.minSessionMinutes} minutes. From level 5 up, only diamonds count.
        </p>
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-190 border-collapse text-right tabular-nums">
            <thead>
              <tr className="border-b border-line text-xs font-bold uppercase tracking-wide text-muted">
                <th scope="col" className="px-4 py-3 text-left">Level</th>
                <th scope="col" className="px-4 py-3">Diamonds / month</th>
                <th scope="col" className="px-4 py-3">Live hours</th>
                <th scope="col" className="px-4 py-3">Valid days</th>
                <th scope="col" className="px-4 py-3">Host salary</th>
                <th scope="col" className="px-4 py-3">Or as coins (+{bonusPct}%)</th>
                <th scope="col" className="px-4 py-3">Agency bonus ({agencyPct}%)</th>
              </tr>
            </thead>
            <tbody>
              {p.live.levels.map((l) => (
                <tr key={l.level} className="whitespace-nowrap border-t border-line first:border-t-0">
                  <td className="px-4 py-2.5 text-left text-base font-extrabold">{l.level}</td>
                  <td className="px-4 py-2.5">{num(l.diamonds)}</td>
                  <td className="px-4 py-2.5">{l.hours ? `${l.hours} h` : "Not needed"}</td>
                  <td className="px-4 py-2.5">{l.days || "Not needed"}</td>
                  <td className="px-4 py-2.5 font-bold">{dollars(p, l.salary)}</td>
                  <td className="px-4 py-2.5 text-gold">{num((l.salary / p.rupeesPerCoin) * (1 + p.coinBonus))}</td>
                  <td className="px-4 py-2.5">{dollars(p, l.salary * p.agencyShare)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-extrabold">Salary calculator</h2>
        <Calculator policy={p} />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-extrabold">Rules</h2>
        <ul className="flex max-w-2xl list-disc flex-col gap-2 pl-5 marker:text-primary">
          <li>The salary month runs from the 1st to the last day of the month, India time.</li>
          <li>Each level pays the fixed salary shown in the table.</li>
          <li>Diamonds earned above the reached level&apos;s target do not add to the salary.</li>
          <li>The level is the highest one whose diamond target is met.</li>
          <li>
            Mic hours count while the host is on a seat in an audio room, muted or not. Each stay must be at least {p.mic.minSessionMinutes} minutes, and a host can take a seat
            several times a day. A day counts once its stays add up to {p.mic.minMinutesPerDay} minutes, and at most {p.mic.maxMinutesPerDay / 60} hours count each day.
          </li>
          <li>
            Lower levels need more mic hours. A host who doesn&apos;t complete the hours for their level is paid {Math.round(p.mic.missedShare * 100)}% of its salary.
          </li>
          {firstNoMic ? <li>Levels {firstNoMic} and above need no mic hours: gifts alone reach them.</li> : null}
          <li>Only diamonds and mic time from after the host joined the agency count.</li>
          <li>
            Salary is paid once a month, as cash or, if the host chose coins in the app before the month is paid, as coins with {bonusPct}% extra.
          </li>
          <li>
            Hosts can convert their diamonds to coins at any time ({Math.round(p.rupeesPerCoin / p.rupeesPerDiamond)} diamonds = 1 coin). What they convert is taken off that
            month&apos;s salary at {dollars(p, 1000 * p.rupeesPerDiamond)} per 1,000 diamonds.
          </li>
          <li>When the month is paid, the host&apos;s remaining diamonds from that month are settled by the salary: anything above the level reached, or all of them below level 1, lapses.</li>
          <li>The agency owner&apos;s bonus is {agencyPct}% of each host&apos;s full level salary. It is paid by VoyaLive, not taken from the host, and always paid in cash.</li>
          <li>An agency must keep at least {p.agencyMinHosts} hosts reaching level 1 each month. Agencies below that may be reviewed by VoyaLive.</li>
          <li>A host leaves an agency only when the agency owner agrees, or after 3 months with no activity on their account.</li>
          <li>Room owners get 10% of the coins of every gift sent in their room (15% for gifts sent before 4 January 2027), added up over each week (Monday to Sunday) and paid as diamonds on Monday.</li>
          <li>Cash can be withdrawn to a bank account from {dollars(p, p.minWithdrawalRupees)}.</li>
          <li>Tax is deducted at source where Indian law requires it.</li>
        </ul>
      </section>
    </div>
  );
}

const Step = ({ big, small }: { big: string; small: string }) => (
  <div className="flex flex-col gap-1 rounded-2xl border border-line bg-surface p-4">
    <b className="text-2xl font-extrabold tabular-nums">{big}</b>
    <span className="text-sm text-muted">{small}</span>
  </div>
);
