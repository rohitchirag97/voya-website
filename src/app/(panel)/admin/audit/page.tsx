import Link from "next/link";
import { redirect } from "next/navigation";
import { button, Card, first, ghost, input, ist, Pill } from "@/components/ui";
import { api, ApiError, can, requireMe } from "@/lib/api";

type Entry = { id: number; role: string; method: string; path: string; body: unknown; status: number; ip: string | null; createdAt: string; actor: { id: string; publicId: number; displayName: string | null } };
type Page = { entries: Entry[]; next: number | null; roles: string[] };

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const VERB: Record<string, string> = { POST: "Did", PUT: "Changed", PATCH: "Changed", DELETE: "Removed" };

// Every change made by staff (Official, Official host, custom roles) and approved team members (Super Admin, Admin, BD,
// Agency, Coin seller), from the panel or the app. Private messages and sign-in aren't recorded; coins have their own audit.
export default async function AuditLog({ searchParams }: PageProps<"/admin/audit">) {
  const me = await requireMe();
  if (!can(me, "audit.view")) redirect("/dashboard");
  const sp = await searchParams;
  const f = { actor: first(sp.actor).trim(), role: first(sp.role).trim(), from: isDate(first(sp.from)) ? first(sp.from) : "", to: isDate(first(sp.to)) ? first(sp.to) : "" };
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
  const before = Number(first(sp.before)) || 0;
  const q = new URLSearchParams();
  if (f.actor) q.set("actor", f.actor);
  if (f.role) q.set("role", f.role);
  if (f.from) q.set("from", `${f.from}T00:00:00+05:30`);
  if (f.to) q.set("to", `${f.to}T23:59:59.999+05:30`);
  if (before) q.set("before", String(before));
  let error: string | null = null;
  const data = await api<Page>("GET", `/admin/audit?${q}`).catch((e) => {
    error = e instanceof ApiError ? e.message : "Couldn't load the audit log";
    return null;
  });
  const link = (extra: Record<string, string | number>) => `/admin/audit?${new URLSearchParams({ ...Object.fromEntries(qs), ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, String(v)])) })}`;

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Audit log</h1>
        <p className="mt-1 text-sm text-muted">
          Every change made by staff and team members (Official, Official host, Super Admin, Admin, BD, Agency, Coin seller and any other staff role), in the panel or the app. Passwords and codes are hidden.
          Private messages and sign-in aren&apos;t recorded, and coin movements are in Coin audit.
        </p>
      </div>

      <Card title="Filter" hint="Who: profile ID or Special ID. Dates are India days, both included.">
        <form key={qs.toString()} className="flex flex-wrap items-end gap-3 [&_input]:min-w-36">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-ink">Who</span>
            <input name="actor" defaultValue={f.actor} placeholder="Anyone" className={input} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-ink">Role</span>
            <select name="role" defaultValue={f.role} className={input}>
              <option value="">Any</option>
              {data?.roles.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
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
        </form>
      </Card>

      {error && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">{error}</p>}

      {data && (
        <Card title="Actions" hint="Newest first, 100 per page.">
          {!data.entries.length ? (
            <p className="text-sm text-muted">Nothing recorded.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-muted">
                  <tr>
                    <th className="py-2 pr-4 font-semibold">Time (IST)</th>
                    <th className="py-2 pr-4 font-semibold">Who</th>
                    <th className="py-2 pr-4 font-semibold">Role</th>
                    <th className="py-2 pr-4 font-semibold">Action</th>
                    <th className="py-2 pr-4 font-semibold">Details</th>
                    <th className="py-2 font-semibold">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line align-top">
                  {data.entries.map((e) => (
                    <tr key={e.id}>
                      <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{ist(e.createdAt)}</td>
                      <td className="py-2 pr-4 whitespace-nowrap">
                        <Link href={link({ actor: e.actor.publicId })} className="font-semibold hover:underline">{e.actor.displayName ?? "No name"}</Link>
                        <span className="ml-1 text-muted tabular-nums">{e.actor.publicId}</span>
                      </td>
                      <td className="py-2 pr-4 whitespace-nowrap"><Pill>{e.role}</Pill></td>
                      <td className="py-2 pr-4">
                        <span className="text-muted">{VERB[e.method] ?? e.method}</span> <span className="font-mono text-xs break-all">{e.path}</span>
                      </td>
                      <td className="py-2 pr-4 font-mono text-xs text-muted break-all max-w-md">{e.body ? JSON.stringify(e.body) : "–"}</td>
                      <td className="py-2 font-mono text-xs text-muted whitespace-nowrap">{e.ip ?? "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-4 flex gap-2">
            {before ? <Link href={link({})} className={ghost + " flex items-center"}>Newest</Link> : null}
            {data.next ? <Link href={link({ before: data.next })} className={ghost + " flex items-center"}>Older</Link> : null}
          </div>
        </Card>
      )}
    </>
  );
}
