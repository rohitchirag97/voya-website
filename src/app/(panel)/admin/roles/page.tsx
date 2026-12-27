import { redirect } from "next/navigation";
import { Actions, button, Card, danger, Field, Flash, ghost, Hidden, input, Option, Pill, Section } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { MemberList, type Member } from "@/components/MemberList";
import { addRoleMember, createRole, deleteRole, setStaffRole, updateRole } from "../../../actions";

type Role = { id: string; name: string; color: string; permissions: string[]; showTag: boolean; badgeId: string | null; frameId: string | null; fixed: boolean; members: number; people: Member[] };
type Perm = { key: string; group: string; label: string };
type Item = { kind: string; id: string; name: string; svg: string; svga: string | null };

// Staff roles: each is a name and colour, a set of access switches (each opens a panel menu or an app power), and the
// look everyone in it gets (official tick in its colour, a badge, a frame). One role per person; give roles in Users.
// Seeing this page needs "Assign roles"; changing roles needs "Create and edit roles". The owner's role is fixed.
export default async function Roles({ searchParams }: PageProps<"/admin/roles">) {
  const me = await requireMe();
  if (!can(me, "roles.assign")) redirect("/dashboard");
  const sp = await searchParams;
  const { roles, permissions, items } = await api<{ roles: Role[]; permissions: Perm[]; items: Item[] }>("GET", "/admin/roles");
  const edit = can(me, "roles.manage");
  const name = (id: string | null) => items.find((i) => i.id === id)?.name;

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Roles</h1>
        <p className="mt-1 text-sm text-muted">
          Each role decides what its staff can open and do, and how they look in the app. Open a role to see who has it, add someone by their ID, or remove them. You can only give access you have yourself.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      {edit && (
        <Card title="New role" hint="Pick exactly the access this job needs.">
          <RoleForm permissions={permissions} items={items} mine={me.permissions} />
        </Card>
      )}

      <div className="space-y-3">
        {roles.map((r) => (
          <details key={r.id} className="rounded-3xl border border-line bg-surface shadow-[0_10px_30px_-18px_rgb(76_29_149/0.35)]">
            <summary className="flex cursor-pointer flex-wrap items-center gap-3 px-4 py-3">
              <span className="h-4 w-4 rounded-full" style={{ background: r.color }} aria-hidden />
              <span className="font-semibold">{r.name}</span>
              <span className="text-sm text-muted">
                {r.fixed ? "Everything" : `${r.permissions.length} of ${permissions.length} switches`}
                {r.members ? `, ${r.members} ${r.members === 1 ? "person" : "people"}` : ", nobody yet"}
              </span>
              <span className="ml-auto flex flex-wrap gap-1">
                {r.showTag && <Pill tone="primary">Tick</Pill>}
                {r.badgeId && <Pill tone="gold">Badge: {name(r.badgeId) ?? "?"}</Pill>}
                {r.frameId && <Pill tone="gold">Frame: {name(r.frameId) ?? "?"}</Pill>}
              </span>
            </summary>
            <div className="border-t border-line px-4 py-5 sm:px-6">
              {r.fixed ? (
                <p className="text-sm text-muted">The owner&apos;s role has every switch and can&apos;t be changed. Hand ownership over in Users.</p>
              ) : edit && r.id !== me.staffRole ? (
                <>
                  <RoleForm role={r} permissions={permissions} items={items} mine={me.permissions} />
                  <form action={deleteRole} className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger/5 p-3">
                    <Hidden name="id" value={r.id} />
                    <span className="text-xs text-muted">{r.members ? `${r.members} ${r.members === 1 ? "person goes" : "people go"} back to regular users.` : "Nobody has this role."}</span>
                    <button className={danger}>Delete role</button>
                  </form>
                </>
              ) : (
                <ul className="grid gap-1 text-sm sm:grid-cols-2">
                  {permissions.filter((p) => r.permissions.includes(p.key)).map((p) => (
                    <li key={p.key}>
                      {p.group}: {p.label}
                    </li>
                  ))}
                </ul>
              )}
              <MemberList
                people={r.people}
                back="/admin/roles"
                addAction={addRoleMember}
                removeAction={setStaffRole}
                add={r.fixed ? undefined : <Hidden name="role" value={r.id} />}
                remove={(m) => (r.fixed || m.userId === me.userId ? null : <Hidden name="role" value="" />)}
              />
            </div>
          </details>
        ))}
      </div>
    </>
  );
}

function RoleForm({ role, permissions, items, mine }: { role?: Role; permissions: Perm[]; items: Item[]; mine: string[] }) {
  const groups = [...new Set(permissions.map((p) => p.group))];
  return (
    <form action={role ? updateRole : createRole}>
      {role && <Hidden name="id" value={role.id} />}
      <Section title="Role" description="Its name, and the colour of its official tick.">
        <Field label="Name">
          <input name="name" required maxLength={30} defaultValue={role?.name} placeholder="Event Manager" className={input} />
        </Field>
        <Field label="Tick colour">
          <input name="color" type="color" defaultValue={role?.color ?? "#1D9BF0"} className="h-10 w-20 cursor-pointer rounded-xl border border-line bg-surface p-1" />
        </Field>
      </Section>
      <Section title="Access" description="What this role can open and do. Greyed out: you don't have it yourself, so you can't give it." cols={1}>
        <div className="grid gap-4 @md:grid-cols-2 @2xl:grid-cols-4">
          {groups.map((g) => (
            <div key={g} className="rounded-xl border border-line p-3">
              <p className="mb-2 text-xs font-bold tracking-wide text-muted uppercase">{g}</p>
              <div className="space-y-2">
                {permissions
                  .filter((p) => p.group === g)
                  .map((p) => {
                    const allowed = mine.includes(p.key);
                    return (
                      <label key={p.key} className={`flex items-start gap-2 text-sm ${allowed ? "cursor-pointer" : "opacity-50"}`} title={allowed ? undefined : "You don't have this access yourself"}>
                        <input type="checkbox" name="perm" value={p.key} defaultChecked={role?.permissions.includes(p.key)} disabled={!allowed} className="mt-0.5 h-4 w-4 shrink-0 accent-primary-strong" />
                        {p.label}
                      </label>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Look in the app" description="Made in Items. Taking the role away takes these too." cols={3}>
        <Option name="showTag" label="Official tick" hint="Next to their name, in the role's colour." defaultChecked={role?.showTag ?? true} />
        <Field label="Staff badge" hint="Shown automatically">
          <select name="badgeId" defaultValue={role?.badgeId ?? ""} className={input}>
            <option value="">None</option>
            {items.filter((i) => i.kind === "BADGE").map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Staff frame" hint="Put on for them; they can switch">
          <select name="frameId" defaultValue={role?.frameId ?? ""} className={input}>
            <option value="">None</option>
            {items.filter((i) => i.kind === "AVATAR_FRAME").map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </Field>
      </Section>
      <Actions>
        <button className={role ? ghost : button}>{role ? "Save role" : "Create role"}</button>
      </Actions>
    </form>
  );
}
