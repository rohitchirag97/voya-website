import { redirect } from "next/navigation";
import { Actions, button, Card, danger, Field, fileInput, Flash, ghost, Hidden, input, Pill, Section, sm } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { createAgency, moveTeamMember, setAgencyImage, transferAgency, updateAgency } from "../../../actions";

type Status = "ACTIVE" | "SUSPENDED" | "CLOSED";
type Agency = {
  agencyId: string;
  code: number;
  name: string;
  imageUrl: string | null;
  status: Status;
  kind: "AUDIO" | "LIVE";
  createdAt: string;
  hosts: number;
  owner: { userId: string; displayName: string | null; publicId: number };
  team: { leader: { displayName: string | null; publicId: number; role: string } | null } | null; // null: not in the business team
};

const ROLE = { SUPER_ADMIN: "Super Admin", ADMIN: "Admin", BD: "BD" } as Record<string, string>;

const TONE = { ACTIVE: "success", SUSPENDED: "gold", CLOSED: "muted" } as const;

// Staff create agencies for owners, and rename, suspend, reactivate or close them. Hosts join from the app.
export default async function Agencies({ searchParams }: PageProps<"/admin/agencies">) {
  const me = await requireMe();
  if (!can(me, "agencies.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { agencies } = await api<{ agencies: Agency[] }>("GET", "/admin/agencies");
  const canMove = can(me, "team.approve"); // moving in the business team is a team permission

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Agencies</h1>
        <p className="mt-1 text-sm text-muted">
          Create an agency for its owner. Hosts join in the app with the Agency ID; the owner approves them. Suspending hides the Agency Owner badge and pauses invites; closing lets every host go.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="New agency" hint="The owner gets the Agency Owner badge. They can't be a host anywhere at the same time.">
        <form action={createAgency}>
          <Section title="Agency" description="Who runs it, its name, and which salary sheet its hosts are paid on." cols={3}>
            <Field label="Owner" hint="Profile ID, Special ID or name">
              <input name="owner" required placeholder="e.g. 630000123" className={input} />
            </Field>
            <Field label="Agency name">
              <input name="name" required minLength={2} maxLength={30} placeholder="e.g. Star Voices" className={input} />
            </Field>
            <Field label="Type">
              <select name="kind" required defaultValue="" className={input}>
                <option value="" disabled>
                  Choose a type
                </option>
                <option value="AUDIO">Audio agency (voice rooms)</option>
                <option value="LIVE">Live agency (live streams)</option>
              </select>
            </Field>
          </Section>
          <Actions>
            <button className={button}>Create agency</button>
          </Actions>
        </form>
      </Card>

      {!agencies.length && <p className="text-sm text-muted">No agencies yet.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {agencies.map((a) => (
          <Card
            key={a.agencyId}
            title={a.name}
            hint={
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-mono">Agency ID {a.code}</span>
                <Pill tone={TONE[a.status]}>{a.status.toLowerCase()}</Pill>
                <Pill tone={a.kind === "LIVE" ? "gold" : "muted"}>{a.kind === "LIVE" ? "Live agency" : "Audio agency"}</Pill>
              </span>
            }
          >
            <div className="flex items-center gap-3">
              {a.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- served by the API, not part of the site build
                <img src={a.imageUrl} alt="" width={56} height={56} className="h-14 w-14 rounded-xl object-cover" />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-surface-high text-xl">🏢</span>
              )}
              <p className="text-sm">
                Owner <b>{a.owner.displayName ?? "(no name yet)"}</b> <span className="font-mono text-muted">· {a.owner.publicId}</span>
                <br />
                <b>{a.hosts}</b> {a.hosts === 1 ? "host" : "hosts"}
                <br />
                {!a.team ? (
                  <span className="text-muted">Not in the business team (nobody earns its commission)</span>
                ) : a.team.leader ? (
                  <>
                    Under {ROLE[a.team.leader.role] ?? a.team.leader.role} <b>{a.team.leader.displayName ?? "(no name)"}</b> <span className="font-mono text-muted">· {a.team.leader.publicId}</span>
                  </>
                ) : (
                  <span className="text-muted">Directly under VoyaLive</span>
                )}
              </p>
            </div>
            {a.status !== "CLOSED" && canMove && (
              <form action={moveTeamMember} className="mt-3 flex flex-wrap items-center gap-2">
                <Hidden name="userId" value={a.owner.userId} />
                <Hidden name="name" value={a.name} />
                <Hidden name="back" value="/admin/agencies" />
                <input name="to" maxLength={40} placeholder="BD, Admin or Super Admin ID" aria-label={`Move ${a.name} under`} className={`${input} w-56`} />
                <button className={ghost}>Move under</button>
                <span className="text-xs text-muted">Empty: directly under VoyaLive</span>
              </form>
            )}

            {a.status !== "CLOSED" && (
              <div className="mt-5 space-y-4 border-t border-line pt-4">
                <Group title="Name">
                  <form action={updateAgency} className="flex gap-2">
                    <Hidden name="agencyId" value={a.agencyId} />
                    <input name="name" required minLength={2} maxLength={30} defaultValue={a.name} aria-label={`New name for ${a.name}`} className={`${input} w-full`} />
                    <button className={ghost}>Rename</button>
                  </form>
                </Group>
                <Group title="Owner" hint="Move it to someone else. They run it from now on, this month included.">
                  <form action={transferAgency} className="flex gap-2">
                    <Hidden name="agencyId" value={a.agencyId} />
                    <input name="owner" required maxLength={40} placeholder="New owner: profile ID, special ID or name" aria-label={`New owner for ${a.name}`} className={`${input} w-full`} />
                    <button className={ghost}>Transfer</button>
                  </form>
                </Group>
                <Group title="Image" hint="JPEG or PNG">
                  <form action={setAgencyImage} className="flex items-center gap-2">
                    <Hidden name="agencyId" value={a.agencyId} />
                    <input name="file" type="file" required accept="image/jpeg,image/png" aria-label={`Image for ${a.name}`} className={fileInput} />
                    <button className={ghost}>Upload</button>
                  </form>
                </Group>
                <Group title="Type" hint={a.kind === "LIVE" ? "Hosts are paid on the live sheet." : "Hosts are paid on the audio sheet."}>
                  <form action={updateAgency}>
                    <Hidden name="agencyId" value={a.agencyId} />
                    <Hidden name="kind" value={a.kind === "LIVE" ? "AUDIO" : "LIVE"} />
                    <button className={`${ghost} ${sm}`}>{a.kind === "LIVE" ? "Make audio agency" : "Make live agency"}</button>
                  </form>
                </Group>
                <Group title="Status" hint="Suspending hides the badge and pauses invites. Closing lets every host go.">
                  <div className="flex flex-wrap gap-2">
                    <StatusButton agencyId={a.agencyId} status={a.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"} label={a.status === "ACTIVE" ? "Suspend" : "Reactivate"} />
                    <StatusButton agencyId={a.agencyId} status="CLOSED" label="Close agency" />
                  </div>
                </Group>
              </div>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}

function StatusButton({ agencyId, status, label }: { agencyId: string; status: Status; label: string }) {
  return (
    <form action={updateAgency}>
      <Hidden name="agencyId" value={agencyId} />
      <Hidden name="status" value={status} />
      <button className={`${status === "ACTIVE" ? button : danger} ${sm}`}>{label}</button>
    </form>
  );
}

// One labelled row in an agency card.
function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 sm:grid-cols-[110px_minmax(0,1fr)] sm:items-start">
      <div className="pt-2">
        <p className="text-[13px] font-semibold text-ink">{title}</p>
      </div>
      <div className="min-w-0 space-y-1">
        {children}
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
    </div>
  );
}
