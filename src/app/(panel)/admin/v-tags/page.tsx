import { redirect } from "next/navigation";
import { Actions, button, Card, danger, Field, Flash, ghost, Hidden, input, Section } from "@/components/ui";
import { VTagMark } from "@/components/VTagMark";
import { VTagOrder } from "@/components/VTagOrder";
import { api, can, requireMe } from "@/lib/api";
import { MemberList, type Member } from "@/components/MemberList";
import { addVTagHolder, createVTag, deleteVTag, removeVTagHolder, updateVTag } from "../../../actions";

type VTag = { key: string; label: string; color: string; description: string; sortOrder: number };

// V tag types: each a name and a colour; the V on it is always white. Give one to a person on the Users page.
export default async function VTags({ searchParams }: PageProps<"/admin/v-tags">) {
  const me = await requireMe();
  if (!can(me, "vTags.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { vTags, holders } = await api<{ vTags: VTag[]; holders: (Member & { vTags: string[] })[] }>("GET", "/admin/v-tags");

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">V tags</h1>
        <p className="mt-1 text-sm text-muted">
          Verification marks. Each type has a name and a colour (the V is always white). Someone with several shows one V, in the colour of their highest type in the order below, then every name in that order: “V Official Host, Verified Singer”. Give them on the Users page; deleting a type takes it off everyone.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="Order" hint="Drag a type up or down; it saves when you let go. Top is highest.">
        {vTags.length ? <VTagOrder tags={vTags} /> : <p className="text-sm text-muted">No types yet.</p>}
      </Card>

      <Card title="New type" hint="New types go to the bottom of the order.">
        <form action={createVTag}>
          <Section title="Tag" description="The V is always white, on your colour." cols={3}>
            <Field label="Name">
              <input name="label" required maxLength={30} placeholder="e.g. Verified DJ" className={input} />
            </Field>
            <Field label="Colour">
              <input name="color" type="color" defaultValue="#2F9BFF" className="h-10 w-20 cursor-pointer rounded-xl border border-line bg-surface p-1" />
            </Field>
            <Field label="Description" hint="Shown when someone taps the tag">
              <input name="description" maxLength={300} placeholder="e.g. VoyaLive has verified this account as a DJ." className={input} />
            </Field>
          </Section>
          <Actions>
            <button className={button}>Add type</button>
          </Actions>
        </form>
      </Card>

      <Card title="Types" hint="Edit a name, colour or description.">
        {vTags.length ? (
          <div className="space-y-3">
            {vTags.map((t) => (
              <div key={t.key} className="flex flex-wrap items-end gap-3 rounded-xl border border-line p-4">
                <span className="flex h-10 items-center" aria-hidden>
                  <VTagMark color={t.color} size={24} />
                </span>
                <form action={updateVTag} className="grid min-w-0 flex-1 items-end gap-3 sm:grid-cols-[minmax(0,12rem)_5rem_minmax(0,1fr)_auto]">
                  <Hidden name="id" value={t.key} />
                  <Field label="Name">
                    <input name="label" required maxLength={30} defaultValue={t.label} className={input} />
                  </Field>
                  <Field label="Colour">
                    <input name="color" type="color" defaultValue={t.color} className="h-10 w-20 cursor-pointer rounded-xl border border-line bg-surface p-1" />
                  </Field>
                  <Field label="Description">
                    <input name="description" maxLength={300} defaultValue={t.description} className={input} />
                  </Field>
                  <button className={ghost}>Save</button>
                </form>
                <form action={deleteVTag}>
                  <Hidden name="id" value={t.key} />
                  <button className={danger} title="Deleting takes it off everyone">Delete</button>
                </form>
                <div className="w-full">
                  <MemberList
                    people={holders.filter((h) => h.vTags.includes(t.key))}
                    back="/admin/v-tags"
                    addAction={addVTagHolder}
                    removeAction={removeVTagHolder}
                    add={<Hidden name="tag" value={t.key} />}
                    remove={(m) => holders.find((h) => h.userId === m.userId)!.vTags.filter((k) => k !== t.key).map((k) => <Hidden key={k} name="keep" value={k} />)}
                  />
                </div>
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
