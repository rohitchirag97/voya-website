import Link from "next/link";
import { redirect } from "next/navigation";
import { button, Card, first, fmt, ghost, input, ist, Pill } from "@/components/ui";
import { api, ApiError, can, requireMe } from "@/lib/api";
import { usdInr } from "@/lib/money";

type Row = { at: string; userId: string; publicId: number; displayName: string | null; packageId: string; coins: number; rupees: number; source: string; orderId: string | null; sellerPublicId: number | null; sellerName: string | null };
type Data = { rows: Row[]; nextBefore: string | null; totals: { count: number; rupees: number; buyers: number } };

const SOURCES = { google: "Google Play (real money)", test: "Google Play test orders", seller: "Coin sellers", all: "All" } as const;
const SOURCE_LABEL: Record<string, { text: string; tone: "success" | "muted" | "primary" | "gold" }> = {
  GOOGLE: { text: "Google Play", tone: "success" },
  GOOGLE_TEST: { text: "Test order", tone: "muted" },
  SELLER: { text: "Coin seller", tone: "primary" },
  DEV: { text: "Dev", tone: "muted" },
};
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

// Who bought coins: every successful purchase, newest first. Google Play rows show Google's order number (GPA.…),
// the same one Play Console shows under Order management, so a refund request can be matched to the user.
export default async function Purchases({ searchParams }: PageProps<"/admin/purchases">) {
  const me = await requireMe();
  const money = (rupees: number) => usdInr(rupees * 100, me.coinsPerDollar);
  if (!can(me, "purchases.view")) redirect("/dashboard");
  const sp = await searchParams;
  const src = first(sp.source);
  const f = {
    source: src in SOURCES ? src : "google",
    user: first(sp.user).trim(),
    from: isDate(first(sp.from)) ? first(sp.from) : "",
    to: isDate(first(sp.to)) ? first(sp.to) : "",
  };
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
  const before = first(sp.before);
  let error = f.from && f.to && f.from > f.to ? "Start date must be on or before end date" : null;
  const data = error
    ? null
    : await api<Data>("GET", `/admin/purchases?${qs}${before ? `&before=${encodeURIComponent(before)}` : ""}`).catch((e) => {
        error = e instanceof ApiError ? e.message : "Couldn't load purchases";
        return null;
      });
  const pageLink = (extra: Record<string, string>) => `/admin/purchases?${new URLSearchParams({ ...Object.fromEntries(qs), ...extra })}`;

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Purchases</h1>
        <p className="mt-1 text-sm text-muted">
          Every coin purchase that went through. Google Play amounts are what the buyer paid, before Google&apos;s fee. The order number matches Play Console → Order management.
        </p>
      </div>

      <Card title="Filter" hint="User: profile ID, Special ID or exact name. Dates are India days, both included.">
        <form key={qs.toString()} className="flex flex-wrap items-end gap-3 [&_input]:min-w-36">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-ink">Source</span>
            <select name="source" defaultValue={f.source} className={input}>
              {Object.entries(SOURCES).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-ink">User</span>
            <input name="user" defaultValue={f.user} placeholder="Any" className={input} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-ink">From</span>
            <input type="date" name="from" defaultValue={f.from} className={input} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-ink">To</span>
            <input type="date" name="to" defaultValue={f.to} className={input} />
          </label>
          <button className={button}>Show</button>
          <a href={`/admin/purchases/csv?${qs}`} className={ghost + " flex items-center"} download>
            Download CSV
          </a>
        </form>
      </Card>

      {error && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">{error}</p>}

      {data && (
        <>
          <section className="grid gap-3 sm:grid-cols-3" aria-label="Totals for the filters above">
            <Total label="Purchases" value={fmt(data.totals.count)} />
            <Total label="Amount" value={money(data.totals.rupees)} />
            <Total label="Buyers" value={fmt(data.totals.buyers)} />
          </section>

          <Card title="Purchases" hint="Newest first, 100 per page.">
            {!data.rows.length ? (
              <p className="text-sm text-muted">No purchases.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-muted">
                    <tr>
                      <th className="py-2 pr-4 font-semibold">Time (IST)</th>
                      <th className="py-2 pr-4 font-semibold">User</th>
                      <th className="py-2 pr-4 font-semibold">Pack</th>
                      <th className="py-2 pr-4 text-right font-semibold">Coins</th>
                      <th className="py-2 pr-4 text-right font-semibold">Paid</th>
                      <th className="py-2 pr-4 font-semibold">Source</th>
                      <th className="py-2 pr-4 font-semibold">Sold by</th>
                      <th className="py-2 font-semibold">Order number</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line tabular-nums">
                    {data.rows.map((r) => {
                      const s = SOURCE_LABEL[r.source] ?? { text: r.source, tone: "muted" as const };
                      return (
                        <tr key={`${r.at}${r.userId}`}>
                          <td className="py-2 pr-4 whitespace-nowrap">{ist(r.at)}</td>
                          <td className="py-2 pr-4 whitespace-nowrap">
                            <Link href={pageLink({ user: String(r.publicId) })} className="font-semibold hover:underline">{r.displayName ?? "No name"}</Link>
                            <span className="ml-1 text-muted">{r.publicId}</span>
                          </td>
                          <td className="py-2 pr-4 font-mono text-xs whitespace-nowrap">{r.packageId}</td>
                          <td className="py-2 pr-4 text-right">{fmt(r.coins)}</td>
                          <td className="py-2 pr-4 text-right font-semibold">{money(r.rupees)}</td>
                          <td className="py-2 pr-4 whitespace-nowrap"><Pill tone={s.tone}>{s.text}</Pill></td>
                          <td className="py-2 pr-4 whitespace-nowrap">
                            {r.sellerPublicId ? (
                              <>
                                <span className="font-semibold">{r.sellerName ?? "No name"}</span>
                                <span className="ml-1 text-muted">{r.sellerPublicId}</span>
                              </>
                            ) : (
                              <span className="text-muted">–</span>
                            )}
                          </td>
                          <td className="py-2 font-mono text-xs text-muted break-all">{r.orderId ?? "–"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <div className="mt-4 flex gap-2">
              {before ? <Link href={pageLink({})} className={ghost + " flex items-center"}>Newest</Link> : null}
              {data.nextBefore ? <Link href={pageLink({ before: data.nextBefore })} className={ghost + " flex items-center"}>Older</Link> : null}
            </div>
          </Card>
        </>
      )}
    </>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-line bg-surface shadow-[0_10px_30px_-18px_rgb(76_29_149/0.35)] p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tabular-nums">{value}</p>
    </div>
  );
}
