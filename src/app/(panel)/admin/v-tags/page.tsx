import { redirect } from "next/navigation";
import { Card, Flash, ghost, button, danger, input, Hidden } from "@/components/ui";
import { VTagMark } from "@/components/VTagMark";
import { api, can, requireMe } from "@/lib/api";
import { createVTag, deleteVTag, updateVTag } from "../../../actions";

type VTag = { key: string; label: string; color: string; description: string; sortOrder: number };

// V tag types: each a name and a colour; the V on it is always white. Give one to a person on the Users page.
export default async function VTags({ searchParams }: PageProps<"/admin/v-tags">) {
  const me = await requireMe();
  if (!can(me, "vTags.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { vTags } = await api<{ vTags: VTag[] }>("GET", "/admin/v-tags");

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">V tags</h1>
        <p className="mt-1 text-sm text-muted">
          Verification marks. Each type has a name, a colour (the V is always white) and a rank. Someone with several shows one V, in the colour of their highest-ranked type, then every name in rank order: “V Official Host, Verified Singer”. Lower rank number = higher up. Give them on the Users page; deleting a type takes it off everyone.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="New type">
        <form action={createVTag} className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-semibold text-muted">
            Rank
            <input name="sortOrder" type="number" min={0} max={9999} defaultValue={100} className={`${input} mt-1.5 block w-20`} />
          </label>
          <label className="text-xs font-semibold text-muted">
            Name
            <input name="label" required maxLength={30} placeholder="e.g. Verified DJ" className={`${input} mt-1.5 block w-56`} />
          </label>
          <label className="text-xs font-semibold text-muted">
            Colour
            <input name="color" type="color" defaultValue="#2F9BFF" className="mt-1.5 block h-10 w-16 cursor-pointer rounded-lg border border-line bg-surface p-1" />
          </label>
          <label className="min-w-64 flex-1 text-xs font-semibold text-muted">
            Description (shown when someone taps the tag)
            <input name="description" maxLength={300} placeholder="e.g. VoyaLive has verified this account as a DJ." className={`${input} mt-1.5 block w-full`} />
          </label>
          <button className={button}>Add</button>
        </form>
      </Card>

      <Card title="Types" hint="Highest rank first.">
        {vTags.length ? (
          <div className="space-y-3">
            {vTags.map((t) => (
              <div key={t.key} className="flex flex-wrap items-end gap-3 rounded-xl border border-line p-3">
                <form action={updateVTag} className="flex flex-1 flex-wrap items-end gap-3">
                  <Hidden name="id" value={t.key} />
                  <span className="flex h-10 items-center gap-1.5 text-sm font-bold" style={{ color: t.color }}>
                    <VTagMark color={t.color} size={22} />
                  </span>
                  <label className="text-xs font-semibold text-muted">
                    Rank
                    <input name="sortOrder" type="number" required min={0} max={9999} defaultValue={t.sortOrder} className={`${input} mt-1.5 block w-20`} />
                  </label>
                  <label className="text-xs font-semibold text-muted">
                    Name
                    <input name="label" required maxLength={30} defaultValue={t.label} className={`${input} mt-1.5 block w-56`} />
                  </label>
                  <label className="text-xs font-semibold text-muted">
                    Colour
                    <input name="color" type="color" defaultValue={t.color} className="mt-1.5 block h-10 w-16 cursor-pointer rounded-lg border border-line bg-surface p-1" />
                  </label>
                  <label className="min-w-64 flex-1 text-xs font-semibold text-muted">
                    Description
                    <input name="description" maxLength={300} defaultValue={t.description} className={`${input} mt-1.5 block w-full`} />
                  </label>
                  <button className={ghost}>Save</button>
                </form>
                <form action={deleteVTag}>
                  <Hidden name="id" value={t.key} />
                  <button className={danger}>Delete</button>
                </form>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">No types yet.</p>
        )}
      </Card>
    </>
  );
}
