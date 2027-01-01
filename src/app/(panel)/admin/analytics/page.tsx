import { redirect } from "next/navigation";
import { Card, fmt } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { usdInr } from "@/lib/money";

type Day = { day: string; newUsers: number; activeUsers: number; googleRupees: number; sellerRupees: number };
type Data = {
  totalUsers: number;
  newToday: number;
  new7d: number;
  new30d: number;
  activeToday: number;
  active7d: number;
  active30d: number;
  onlineNow: number;
  liveRooms: number;
  googleToday: number;
  google7d: number;
  google30d: number;
  seller30d: number;
  payers30d: number;
  giftCoins30d: number;
  days: Day[];
};

export const dynamic = "force-dynamic";

const dayLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

// Users, activity and money in at a glance, then the last 30 India days. Live numbers on every visit.
export default async function Analytics() {
  const me = await requireMe();
  const money = (rupees: number) => usdInr(rupees * 100, me.coinsPerDollar);
  if (!can(me, "analytics.view")) redirect("/dashboard");
  const d = await api<Data>("GET", "/admin/analytics");

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Analytics</h1>
        <p className="mt-1 text-sm text-muted">India time. Money is what buyers paid, before Google’s fee; test purchases are left out.</p>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Right now">
        <Stat label="Online now" value={fmt(d.onlineNow)} note="phones connected" />
        <Stat label="Live rooms" value={fmt(d.liveRooms)} />
        <Stat label="Total users" value={fmt(d.totalUsers)} />
        <Stat label="Paying users" value={fmt(d.payers30d)} note="last 30 days" />
      </section>

      <Card title="Users">
        <Periods rows={[
          ["New sign-ups", d.newToday, d.new7d, d.new30d],
          ["Active (opened the app)", d.activeToday, d.active7d, d.active30d],
        ]} format={fmt} />
      </Card>

      <Card title="Money in">
        <Periods rows={[["Google Play", d.googleToday, d.google7d, d.google30d]]} format={money} />
        <p className="mt-3 text-sm text-muted">
          Coin sellers paid {money(d.seller30d)} for coins in the last 30 days (upfront, at 103.5 or 108 coins per ₹1 since January 2027). Users sent {fmt(d.giftCoins30d)} coins in gifts.
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Chart title="New sign-ups per day" days={d.days} pick={(x) => x.newUsers} format={fmt} />
        <Chart title="People in rooms per day" days={d.days} pick={(x) => x.activeUsers} format={fmt} />
        <Chart title="Google Play per day" days={d.days} pick={(x) => x.googleRupees} format={money} />
        <Chart title="Coin seller payments per day" days={d.days} pick={(x) => x.sellerRupees} format={money} />
      </div>

      <details className="rounded-3xl border border-line bg-surface shadow-[0_10px_30px_-18px_rgb(76_29_149/0.35)] p-4">
        <summary className="cursor-pointer text-sm font-semibold">Show the numbers as a table</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-140 text-right text-sm tabular-nums">
            <thead>
              <tr className="border-b border-line text-xs font-bold uppercase tracking-wide text-muted">
                <th scope="col" className="py-2 text-left">Day</th>
                <th scope="col" className="py-2">New sign-ups</th>
                <th scope="col" className="py-2">In rooms</th>
                <th scope="col" className="py-2">Google Play</th>
                <th scope="col" className="py-2">Coin sellers</th>
              </tr>
            </thead>
            <tbody>
              {[...d.days].reverse().map((x) => (
                <tr key={x.day} className="border-b border-line/60">
                  <td className="py-1.5 text-left">{dayLabel(x.day)}</td>
                  <td>{fmt(x.newUsers)}</td>
                  <td>{fmt(x.activeUsers)}</td>
                  <td>{money(x.googleRupees)}</td>
                  <td>{money(x.sellerRupees)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-line bg-surface p-5 shadow-[0_10px_30px_-18px_rgb(76_29_149/0.35)]">
      <span aria-hidden className="absolute -top-8 -right-8 h-24 w-24 rounded-full bg-linear-to-br from-primary/25 to-pink/25 blur-xl" />
      <p className="text-xs font-bold uppercase tracking-wider text-[#6d5a99]">{label}</p>
      <p className="mt-1 bg-linear-to-r from-violet-deep to-violet bg-clip-text text-3xl font-extrabold tabular-nums text-transparent">{value}</p>
      {note && <p className="mt-0.5 text-xs text-muted">{note}</p>}
    </div>
  );
}

function Periods({ rows, format }: { rows: [string, number, number, number][]; format: (n: number) => string }) {
  return (
    <table className="w-full text-right text-sm tabular-nums">
      <thead>
        <tr className="text-xs font-bold uppercase tracking-wide text-muted">
          <th scope="col" className="pb-2 text-left"><span className="sr-only">Measure</span></th>
          <th scope="col" className="pb-2">Today</th>
          <th scope="col" className="pb-2">7 days</th>
          <th scope="col" className="pb-2">30 days</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, a, b, c]) => (
          <tr key={label} className="border-t border-line">
            <th scope="row" className="py-2 text-left font-semibold">{label}</th>
            <td className="py-2 text-lg font-bold">{format(a)}</td>
            <td className="py-2 text-lg font-bold">{format(b)}</td>
            <td className="py-2 text-lg font-bold">{format(c)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// One measure per chart (never two scales on one axis): thin bars rounded at the top, a 2px gap between them,
// a light grid at the top value and half way, and the exact number on hover or focus.
function Chart({ title, days, pick, format }: { title: string; days: Day[]; pick: (d: Day) => number; format: (n: number) => string }) {
  const [W, H, left] = [600, 180, format(0).includes("(") ? 84 : 52]; // money labels are wider
  const bottom = 22, top = 8;
  const values = days.map(pick);
  const max = Math.max(...values, 1);
  const slot = (W - left) / days.length;
  const bar = Math.max(slot - 2, 2);
  const y = (v: number) => top + (H - top - bottom) * (1 - v / max);
  const total = values.reduce((s, v) => s + v, 0);
  return (
    <div className="rounded-3xl border border-line bg-surface shadow-[0_10px_30px_-18px_rgb(76_29_149/0.35)] p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-bold">{title}</h2>
        <p className="text-sm text-muted tabular-nums">{format(total)} in 30 days</p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full" role="img" aria-label={`${title}, last 30 days. Total ${format(total)}.`}>
        {[max, max / 2].map((g) => (
          <g key={g}>
            <line x1={left} x2={W} y1={y(g)} y2={y(g)} stroke="var(--border)" strokeWidth="1" />
            <text y={y(g) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
              {/* "$5.35 (₹500)": the rupees on a second line */}
              {format(g).split(" ").map((t, i) => <tspan key={i} x={left - 8} dy={i * 12}>{t}</tspan>)}
            </text>
          </g>
        ))}
        <line x1={left} x2={W} y1={H - bottom} y2={H - bottom} stroke="var(--muted)" strokeWidth="1" />
        {days.map((d, i) => {
          const v = pick(d);
          const x = left + i * slot + 1;
          const h = H - bottom - y(v);
          return (
            <g key={d.day} tabIndex={0} className="outline-none [&:focus>.bar]:opacity-80 [&:hover>.bar]:opacity-80">
              <title>{`${dayLabel(d.day)}: ${format(v)}`}</title>
              {/* hit target: the whole column, taller than the bar */}
              <rect x={x - 1} y={top} width={slot} height={H - top - bottom} fill="transparent" />
              {v > 0 && <path className="bar" d={roundedTop(x, y(v), bar, h, Math.min(4, h, bar / 2))} fill="var(--primary-strong)" />}
            </g>
          );
        })}
        {[0, Math.floor(days.length / 2), days.length - 1].map((i) => (
          <text key={i} x={left + i * slot + slot / 2} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">{dayLabel(days[i].day)}</text>
        ))}
      </svg>
    </div>
  );
}

// A bar with rounded top corners and a flat base on the axis.
function roundedTop(x: number, yTop: number, w: number, h: number, r: number) {
  const b = yTop + h;
  return `M${x},${b}V${yTop + r}Q${x},${yTop} ${x + r},${yTop}H${x + w - r}Q${x + w},${yTop} ${x + w},${yTop + r}V${b}Z`;
}
