import { usd } from "./money";

// The host salary policy, from the API (server/src/lib/salaryLevels.ts is the only copy of the numbers).

export type Level = { level: number; diamonds: number; hours: number; salary: number };
export type Policy = {
  levels: Level[];
  mic: { minSessionMinutes: number; minMinutesPerDay: number; maxMinutesPerDay: number; missedShare: number };
  agencyShare: number; // the owner's share of each host's salary
  coinBonus: number; // extra on a salary taken as coins (0.1 = +10%)
  agencyMinHosts: number; // hosts at level 1+ an agency should have each month
  rupeesPerDiamond: number; // what an early conversion takes off the salary
  diamondSharePercent: number; // diamonds a host earns per 100 coins gifted
  rupeesPerCoin: number;
  coinsPerDollar?: number;
  minWithdrawalRupees: number;
  live: { levels: (Level & { days: number })[]; rupeesPerDiamond: number; validDayMinutes: number; minSessionMinutes: number }; // live agencies' sheet
};

// Fetched on every visit (the page is rendered per request), so a change on the server shows at once.
export async function getPolicy(): Promise<Policy> {
  const res = await fetch(`${process.env.API_URL}/v1/salary-policy`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Salary policy unavailable (${res.status})`);
  return res.json();
}

// The highest level whose diamonds are met, or undefined below level 1. Missing its mic hours pays mic.missedShare of the salary.
export const levelFor = (p: Policy, diamonds: number) => p.levels.findLast((l) => diamonds >= l.diamonds);

export const num = (n: number) => Math.round(n).toLocaleString("en-IN");
export const dollars = (p: Policy, rupees: number) => usd(rupees * 100, p.coinsPerDollar);
