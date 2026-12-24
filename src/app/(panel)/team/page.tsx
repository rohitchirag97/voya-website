import { Actions, button, Card, danger, Field, Flash, ghost, Hidden, input, ist, Pill, Section, sm } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { addTeamMember, decideTeamMember, moveTeamMember, removeTeamMember, setTeamLook } from "../../actions";

type Role = "SUPER_ADMIN" | "ADMIN" | "BD" | "AGENCY" | "COIN_SELLER";
type Member = { userId: string; displayName: string | null; publicId: number; role: Role; status: "PENDING" | "APPROVED"; agencyName: string | null; createdAt: string };
type Mine = { me: { role: Role; status: string } | null; canAdd: Role[]; approver: boolean; members: Member[] };
type Pending = Member & { addedBy: { displayName: string | null; publicId: number } };
type Anyone = Member & { under: { userId: string; displayName: string | null; publicId: number } | null };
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
  const everyone = t.approver ? (await api<{ members: Anyone[] }>("GET", "/team/all")).members : [];
  const looks = t.approver ? await api<{ looks: Look[]; items: Item[] }>("GET", "/team/looks") : null;
  const editLooks = can(me, "roles.manage");

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Business team</h1>
        <p className="mt-1 text-sm text-muted">
          {t.me ? `You're a ${NAMES[t.me.role]}${t.me.status === "PENDING" ? " (waiting for approval)" : ""}.` : "Super Admins add Admins, BDs, Agencies and Coin sellers; Admins add BDs, Agencies and Coin sellers; BDs add Agencies and Coin sellers."}{" "}
          Nobody gets a role until they accept the offer in the app; a Coin seller then also needs approval from someone else.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      {t.canAdd.length > 0 && (
        <Card title="Add someone to your team" hint="They get an offer in the app and join under you when they accept it. A Coin seller then waits for approval and becomes a top seller. To change the role of someone under you, add them again with the new role.">
          <form action={addTeamMember}>
            <Section title="Person" description="Who joins, and in which role.">
              <Field label="User" hint="Profile ID or Special ID">
                <input name="user" required placeholder="e.g. 630000123" className={input} />
              </Field>
              <Field label="Role">
                <select name="role" className={input}>
                  {t.canAdd.map((r) => (
                    <option key={r} value={r}>
                      {NAMES[r]}
                    </option>
                  ))}
                </select>
              </Field>
            </Section>
            {t.canAdd.includes("AGENCY") && (
              <Section title="Agency" description="Only when adding an Agency. The type sets its salary sheet; one person runs only one agency.">
                <Field label="Agency name">
                  <input name="agencyName" placeholder="e.g. Star Voices" maxLength={40} className={input} />
                </Field>
                <Field label="Agency type">
                  <select name="agencyKind" defaultValue="" className={input}>
                    <option value="" disabled>
                      Choose a type
                    </option>
                    <option value="AUDIO">Audio agency (voice rooms)</option>
                    <option value="LIVE">Live agency (live streams)</option>
                  </select>
                </Field>
              </Section>
            )}
            <Actions>
              <button className={button}>Send offer</button>
            </Actions>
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
                    <button className={`${button} ${sm}`}>Approve</button>
                  </form>
                  <form action={decideTeamMember}>
                    <Hidden name="userId" value={m.userId} />
                    <Hidden name="approve" value="0" />
                    <button className={`${danger} ${sm}`}>Reject</button>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nothing waiting.</p>
          )}
        </Card>
      )}

      {t.approver && (
        <Card
          title="Whole team"
          hint="Move someone under another leader (their whole branch moves with them), or take them out of the team (the people under them move up to their leader; an agency or coin-seller account they run stays)."
        >
          {everyone.length ? (
            <ul className="divide-y divide-line">
              {everyone.map((m) => (
                <li key={m.userId} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-48 flex-1">
                    <p className="font-semibold">{who(m)}</p>
                    <p className="text-xs text-muted">
                      {NAMES[m.role]}
                      {m.agencyName ? ` "${m.agencyName}"` : ""} · under {m.under ? who(m.under) : "VoyaLive"}
                      {m.status === "PENDING" ? " · waiting for approval" : ""}
                    </p>
                  </div>
                  <form action={moveTeamMember} className="flex items-center gap-2">
                    <Hidden name="userId" value={m.userId} />
                    <Hidden name="name" value={m.displayName ?? String(m.publicId)} />
                    <input name="to" placeholder="New leader's ID (empty: VoyaLive)" aria-label={`New leader for ${who(m)}`} className={`${input} w-60`} />
                    <button className={`${ghost} ${sm}`}>Move</button>
                  </form>
                  <details className="relative">
                    <summary className={`${danger} ${sm} cursor-pointer list-none`}>Remove</summary>
                    <form action={removeTeamMember} className="absolute right-0 z-10 mt-2 w-64 rounded-xl border border-line bg-surface p-3 shadow-lg">
                      <Hidden name="userId" value={m.userId} />
                      <Hidden name="name" value={m.displayName ?? String(m.publicId)} />
                      <p className="mb-2 text-sm">Take {m.displayName ?? "them"} out of the team?</p>
                      <button className={`${danger} ${sm}`}>Yes, remove</button>
                    </form>
                  </details>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nobody in the team yet.</p>
          )}
        </Card>
      )}

      {looks && (
        <Card title="Badge and frame for each role" hint="Given when someone starts in the role; saving gives it to everyone already in the role. Make badges and frames in Items.">
          <div className="mb-2 hidden gap-3 px-1 text-xs font-semibold text-muted sm:grid sm:grid-cols-[8rem_1fr_1fr_5rem]">
            <span>Role</span>
            <span>Badge</span>
            <span>Frame</span>
          </div>
          <div className="divide-y divide-line">
            {(Object.keys(NAMES) as Role[]).map((r) => {
              const l = looks.looks.find((x) => x.role === r);
              return (
                <form key={r} action={setTeamLook} className="grid items-center gap-3 py-2.5 sm:grid-cols-[8rem_1fr_1fr_5rem]">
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
                  {editLooks && <button className={`${ghost} ${sm}`}>Save</button>}
                </form>
              );
            })}
          </div>
        </Card>
      )}
    </>
  );
}
