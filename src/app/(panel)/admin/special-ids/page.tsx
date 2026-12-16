import { redirect } from "next/navigation";
import { button, Card, danger, Flash, Hidden, input } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { decideSpecialId } from "../../../actions";

type Request = { id: string; specialId: string; days: number | null; source: string; askedAt: string; userId: string; displayName: string | null; publicId: number; currentSpecialId: string | null };

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
// Where the voucher came from: the monthly SVIP perk, an event prize, or Give to user.
const from = (source: string) => (source.startsWith("svip:") ? "SVIP monthly perk" : source.startsWith("grant:") ? `Give to user (grant #${source.slice(6)})` : "Event prize");

// Special IDs people picked with a voucher. Nothing changes on their profile until it's approved here.
export default async function SpecialIds({ searchParams }: PageProps<"/admin/special-ids">) {
  const me = await requireMe();
  if (!can(me, "specialId.approve")) redirect("/dashboard");
  const sp = await searchParams;
  const { requests } = await api<{ requests: Request[] }>("GET", "/admin/special-id-requests");

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Special ID requests</h1>
        <p className="mt-1 text-sm text-muted">IDs people picked with a voucher. Approving gives them the ID for the voucher&apos;s days. Rejecting returns the voucher so they can pick another.</p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />
      {!requests.length && <p className="text-sm text-muted">No requests waiting.</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {requests.map((r) => (
          <Card key={r.id} title={r.specialId} hint={`${r.displayName ?? "(no name)"} · ID ${r.publicId} · asked ${when(r.askedAt)}`}>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted">From</dt>
              <dd>{from(r.source)}</dd>
              <dt className="text-muted">Lasts</dt>
              <dd>{r.days ? `${r.days} days` : "Forever"}</dd>
              {r.currentSpecialId && (
                <>
                  <dt className="text-muted">Replaces</dt>
                  <dd>{r.currentSpecialId}</dd>
                </>
              )}
            </dl>
            <div className="mt-5 space-y-4 border-t border-line pt-4">
              <form action={decideSpecialId}>
                <Hidden name="id" value={r.id} />
                <Hidden name="approve" value="true" />
                <button className={`${button} w-full`}>Approve {r.specialId}</button>
              </form>
              <form action={decideSpecialId} className="space-y-1.5">
                <Hidden name="id" value={r.id} />
                <Hidden name="approve" value="false" />
                <p className="text-[13px] font-semibold text-ink">Or reject</p>
                <div className="flex gap-2">
                  <input name="note" maxLength={200} placeholder="Reason (they'll see it)" aria-label="Reason for rejecting" className={`${input} w-full`} />
                  <button className={danger}>Reject</button>
                </div>
                <p className="text-xs text-muted">Their voucher comes back so they can pick another.</p>
              </form>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
