import { redirect } from "next/navigation";
import { Actions, button, Card, Field, Flash, fmt, ghost, Hidden, input, Section } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { createCountry, updateCountry } from "../../../actions";

export type Country = { code: string; name: string; idPrefix: number; enabled: boolean; users: number; rooms: number };

// The countries people can pick in the app. A new one shows there at once, with no app update.
export default async function Countries({ searchParams }: PageProps<"/admin/countries">) {
  const me = await requireMe();
  if (!can(me, "features.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { countries } = await api<{ countries: Country[] }>("GET", "/admin/countries");

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Countries</h1>
        <p className="mt-1 text-sm text-muted">
          Each country has its own room list, live list and pinned rooms, and its own first two digits in user IDs. A country you add shows in the app straight away.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="Add a country" hint="The code and ID prefix can’t be changed later.">
        <form action={createCountry}>
          <Section title="Country" description="The flag comes from the code." cols={3}>
            <Field label="Name">
              <input name="name" required minLength={2} maxLength={40} placeholder="e.g. Nepal" className={input} />
            </Field>
            <Field label="Code" hint="Two letters (ISO): NP, AE, SA, PH">
              <input name="code" required pattern="[A-Za-z]{2}" maxLength={2} placeholder="NP" className={`${input} uppercase`} />
            </Field>
            <Field label="ID prefix" hint={`User IDs start with it. In use: ${countries.map((c) => c.idPrefix).join(", ")}`}>
              <input name="idPrefix" type="number" required min={10} max={99} placeholder="e.g. 97" className={input} />
            </Field>
          </Section>
          <Actions>
            <button className={button}>Add country</button>
          </Actions>
        </form>
      </Card>

      <Card title="Countries" hint="Turning one off hides it in the app; its users and rooms stay as they are.">
        <div className="space-y-3">
          {countries.map((c) => (
            <div key={c.code} className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-line p-4">
              <form action={updateCountry} className="flex flex-wrap items-end gap-3">
                <Hidden name="code" value={c.code} />
                <Field label={`${c.code} · IDs start with ${c.idPrefix}`} hint={`${fmt(c.users)} users · ${fmt(c.rooms)} rooms${c.enabled ? "" : " · off"}`}>
                  <input name="name" required minLength={2} maxLength={40} defaultValue={c.name} className={input} />
                </Field>
                <button className={ghost}>Save name</button>
              </form>
              {c.code !== "IN" && (
                <form action={updateCountry}>
                  <Hidden name="code" value={c.code} />
                  <Hidden name="enabled" value={String(!c.enabled)} />
                  <button className={c.enabled ? ghost : button}>{c.enabled ? "Turn off" : "Turn on"}</button>
                </form>
              )}
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
