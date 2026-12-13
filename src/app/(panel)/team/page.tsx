import { button, Card, danger, Flash, ghost, Hidden, input, ist, Pill } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { addTeamMember, decideTeamMember, setTeamLook } from "../../actions";

type Role = "SUPER_ADMIN" | "ADMIN" | "BD" | "AGENCY" | "COIN_SELLER";
type Member = { userId: string; displayName: string | null; publicId: number; role: Role; status: "PENDING" | "APPROVED"; agencyName: string | null; createdAt: string };
type Mine = { me: { role: Role; status: string } | null; canAdd: Role[]; approver: boolean; members: Member[] };
type Pending = Member & { addedBy: { displayName: string | null; publicId: number } };
type Look = { role: Role; badgeId: string | null; frameId: string | null };
type Item = { id: string; name: string; kind: string };

const NAMES: Record<Role, string> = { SUPER_ADMIN: "Super Admin", ADMIN: "Admin", BD: "BD", AGENCY: "Agency", COIN_SELLER: "Coin seller" };
const who = (m: { displayName: string | null; publicId: number }) => `${m.displayName ?? "(no name yet)"} · ID ${m.publicId}`;

// Business team: add people under you (only Coin sellers wait for approval), see your team; approvers also get the queue and
// each role's badge and frame. Commission comes later.
export default async function Team({ searchParams }: PageProps<"/team">) {
  const me = await requireMe();
  const sp = await searchParams;
  const t = await api<Mine>("GET", "/team");
  const queue = t.approver ? (await api<{ pending: Pending[] }>("GET", "/team/pending")).pending : [];
  const looks = t.approver ? await api<{ looks: Look[]; items: Item[] }>("GET", "/team/looks") : null;
  const editLooks = can(me, "roles.manage");

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Business team</h1>
        <p className="mt-1 text-sm text-muted">
          {t.me ? `You're a ${NAMES[t.me.role]}${t.me.status === "PENDING" ? " (waiting for approval)" : ""}.` : "Super Admins add Admins, BDs, Agencies and Coin sellers; Admins add BDs, Agencies and Coin sellers; BDs add Agencies and Coin sellers."}{" "}
          Admins, BDs and Agencies start at once; a Coin seller needs approval from someone else.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      {t.canAdd.length > 0 && (
        <Card title="Add someone to your team" hint="They join under you at once and an Agency opens with the name and type (Audio or Live) you give; the type sets its salary sheet. One person can run only one agency. A Coin seller waits for approval, then becomes a top seller. To change the role of someone under you, add them again with the new role.">
          <form action={addTeamMember} className="grid gap-2 sm:grid-cols-[1fr_auto_1fr_auto_auto]">
            <input name="user" required placeholder="Their profile ID or special ID" aria-label="User" className={input} />
            <select name="role" aria-label="Role" className={input}>
              {t.canAdd.map((r) => (
                <option key={r} value={r}>
                  {NAMES[r]}
                </option>
              ))}
            </select>
            <input name="agencyName" placeholder="Agency name (for an Agency)" maxLength={40} aria-label="Agency name" className={input} />
            <select name="agencyKind" defaultValue="" aria-label="Agency type" className={input}>
              <option value="" disabled>
                Agency type (for an Agency)
              </option>
              <option value="AUDIO">Audio agency (voice rooms)</option>
              <option value="LIVE">Live agency (live streams)</option>
            </select>
            <button className={button}>Add</button>
          </form>
        </Card>
      )}

      {(t.me || t.canAdd.length > 0) && (
        <Card title="My team" hint="The people directly under you.">
          {t.members.length ? (
            <ul className="divide-y divide-line">
              {t.members.map((m) => (
                <li key={m.userId} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="min-w-40 flex-1 font-semibold">{who(m)}</span>
                  <Pill tone="primary">{NAMES[m.role]}</Pill>
                  {m.agencyName && <Pill>{m.agencyName}</Pill>}
                  {m.status === "PENDING" ? <Pill tone="gold">Waiting for approval</Pill> : <Pill tone="success">Approved</Pill>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nobody yet.</p>
          )}
        </Card>
      )}

      {t.approver && (
        <Card title="Waiting for approval" hint="Approving a Coin seller makes them a top seller. You can't approve your own adds.">
          {queue.length ? (
            <ul className="divide-y divide-line">
              {queue.map((m) => (
                <li key={m.userId} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-48 flex-1">
                    <p className="font-semibold">{who(m)}</p>
                    <p className="text-xs text-muted">
                      {NAMES[m.role]}
                      {m.agencyName ? ` "${m.agencyName}"` : ""} · added by {who(m.addedBy)} · {ist(m.createdAt)}
                    </p>
                  </div>
                  <form action={decideTeamMember}>
                    <Hidden name="userId" value={m.userId} />
                    <Hidden name="approve" value="1" />
                    <button className={button}>Approve</button>
                  </form>
                  <form action={decideTeamMember}>
                    <Hidden name="userId" value={m.userId} />
                    <Hidden name="approve" value="0" />
                    <button className={danger}>Reject</button>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nothing waiting.</p>
          )}
        </Card>
      )}

      {looks && (
        <Card title="Badge and frame for each role" hint="Given when someone starts in the role; saving gives it to everyone already in the role. Make badges and frames in Items.">
          <div className="space-y-3">
            {(Object.keys(NAMES) as Role[]).map((r) => {
              const l = looks.looks.find((x) => x.role === r);
              return (
                <form key={r} action={setTeamLook} className="grid items-center gap-2 sm:grid-cols-[8rem_1fr_1fr_auto]">
                  <Hidden name="role" value={r} />
                  <span className="font-semibold">{NAMES[r]}</span>
                  <select name="badgeId" defaultValue={l?.badgeId ?? ""} aria-label={`${NAMES[r]} badge`} disabled={!editLooks} className={input}>
                    <option value="">No badge</option>
                    {looks.items.filter((i) => i.kind === "BADGE").map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </select>
                  <select name="frameId" defaultValue={l?.frameId ?? ""} aria-label={`${NAMES[r]} frame`} disabled={!editLooks} className={input}>
                    <option value="">No frame</option>
                    {looks.items.filter((i) => i.kind === "AVATAR_FRAME").map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </select>
                  {editLooks && <button className={ghost}>Save</button>}
                </form>
              );
            })}
          </div>
        </Card>
      )}
    </>
  );
}
