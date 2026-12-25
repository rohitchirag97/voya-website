import { redirect } from "next/navigation";
import { button, Card, Field, Flash, input } from "@/components/ui";
import { can, requireMe } from "@/lib/api";
import { setRoomLevel, setUserLevel } from "../../../actions";

// Set any user's level (0–101) or any room's level (1–6). Every change lands in the Audit log.
export default async function Levels({ searchParams }: PageProps<"/admin/levels">) {
  const me = await requireMe();
  if (!can(me, "levels.set")) redirect("/dashboard");
  const sp = await searchParams;

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Set levels</h1>
        <p className="mt-1 text-sm text-muted">Change a user&apos;s or a room&apos;s level straight away. Every change is recorded in the Audit log.</p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="User level" hint="Their level points start from the beginning of the new level; recharges keep adding from there. Level 0 removes the level badge.">
        <form action={setUserLevel} className="grid items-end gap-3 sm:grid-cols-[minmax(0,16rem)_8rem_auto]">
          <Field label="User ID or Special ID">
            <input name="user" required maxLength={40} placeholder="e.g. 630000054" className={input} />
          </Field>
          <Field label="Level (0–101)">
            <input name="level" type="number" required min={0} max={101} className={input} />
          </Field>
          <button className={button}>Set user level</button>
        </form>
      </Card>

      <Card title="Room level" hint="Level 1–6. Higher levels allow more admins and co-owners. The room keeps earning points from gifts and visitors after this.">
        <form action={setRoomLevel} className="grid items-end gap-3 sm:grid-cols-[minmax(0,16rem)_8rem_auto]">
          <Field label="Room number">
            <input name="number" type="number" required min={1} placeholder="e.g. 100012" className={input} />
          </Field>
          <Field label="Level (1–6)">
            <input name="level" type="number" required min={1} max={6} className={input} />
          </Field>
          <button className={button}>Set room level</button>
        </form>
      </Card>
    </>
  );
}
