import { redirect } from "next/navigation";
import { ArtPreview } from "@/components/ArtPreview";
import { Actions, button, Card, Field, fileInput, Flash, ghost, Hidden, input, Option, Pill, Section, sm } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { createSvipItem, moveCpBackdrop, removeCpBackdrop, removeSvipFx, updateSvipItem, uploadCpBackdrop, uploadSvipFx } from "../../../actions";

type Asset = { kind: "entry" | "fullEntry" | "seat" | "waves" | "label" | "name" | "badge"; tier: number; svga: string };
type Item = { id: string; kind: "AVATAR_FRAME" | "CHAT_BUBBLE" | "CARD_DECOR"; name: string; svg: string; svga: string | null; style: { gradient: string[]; border: string; text: string; edge?: number } | null; minSvip: number; enabled: boolean };

const TIERS = [1, 2, 3, 4, 5, 6, 7, 8, 9]; // the tiers and their prices are in the server (services/svip.ts)
const FX: { kind: Asset["kind"]; title: string }[] = [
  { kind: "entry", title: "Entry banner" },
  { kind: "fullEntry", title: "Full-screen entrance" }, // optional: leave a tier empty and it has none
  { kind: "seat", title: "Seat medal" },
  { kind: "waves", title: "Speaking waves" }, // round the seat while they talk; empty: the plain ripple
  { kind: "label", title: "Name pill" }, // the small SVIP mark next to names, about 170×50
  { kind: "name", title: "Name shimmer" },
  { kind: "badge", title: "Profile title badge" },
];
const ITEM_KINDS: { kind: Item["kind"]; title: string; hint: string }[] = [
  { kind: "AVATAR_FRAME", title: "SVIP frames", hint: "Members of the tier and above can wear it. Animated SVGA (photo in the middle 80%) or a square PNG/WebP." },
  { kind: "CHAT_BUBBLE", title: "SVIP chat bubbles", hint: "The bubble itself: an SVGA (or PNG/WebP) stretched behind the message, so design it to stretch. Text colour is used on top; the other colours are only for bubbles with no artwork." },
  { kind: "CARD_DECOR", title: "SVIP profile cards", hint: "The trim along the top of the profile card: drawn full width at its own shape, the edge line on the card's top edge (art above it rises over the card). SVGA or PNG/WebP, about 750 wide." },
];

// Every SVIP design in one place: what each tier plays (entry banner, seat medal, name shimmer, profile title badge) and
// its frames, chat bubbles and profile cards. The app loads these from the server, so new designs need no app update.
export default async function Svip({ searchParams }: PageProps<"/admin/svip">) {
  const me = await requireMe();
  if (!can(me, "svip.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { assets, items, cpBackdrops, cpMaxLevel } = await api<{ assets: Asset[]; items: Item[]; cpBackdrops: { fromLevel: number; svga: string }[]; cpMaxLevel: number }>("GET", "/admin/svip");
  const at = (kind: Asset["kind"], tier: number) => assets.find((a) => a.kind === kind && a.tier === tier);

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">SVIP designs</h1>
        <p className="mt-1 text-sm text-muted">Hover any design to play it. Replace one with a new SVGA and phones get it next time they open the app, with no app update.</p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="Tier animations" hint="Empty: that tier doesn't have this design. SVGA (up to 25 MB) or a PNG/WebP picture (up to 2 MB, shown still).">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="py-2 pr-3 font-semibold">Tier</th>
                {FX.map((f) => (
                  <th key={f.kind} className="py-2 pr-3 font-semibold">
                    {f.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TIERS.map((tier) => (
                <tr key={tier} className="border-t border-line align-top">
                  <td className="py-3 pr-3 font-bold">SVIP{tier}</td>
                  {FX.map((f) => {
                    const a = at(f.kind, tier);
                    return (
                      <td key={f.kind} className="py-3 pr-3">
                        <div className="space-y-2">
                          {a ? <ArtPreview svga={a.svga} label={`SVIP${tier} ${f.title.toLowerCase()}`} /> : <span className="block h-12 w-12 rounded-lg border border-dashed border-line" aria-label="None" />}
                          <form action={uploadSvipFx} className="flex flex-col gap-1">
                            <Hidden name="kind" value={f.kind} />
                            <Hidden name="tier" value={String(tier)} />
                            <input name="svga" type="file" accept=".svga,image/png,image/webp,image/jpeg" required className={`${fileInput} w-44 text-xs file:h-7 file:text-xs`} aria-label={`New SVGA or picture for SVIP${tier} ${f.title}`} />
                            <button className={`${ghost} ${sm} w-fit`}>{a ? "Replace" : "Add"}</button>
                          </form>
                          {a && (
                            <form action={removeSvipFx}>
                              <Hidden name="kind" value={f.kind} />
                              <Hidden name="tier" value={String(tier)} />
                              <button className="text-xs font-semibold text-muted hover:text-danger">Remove</button>
                            </form>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card
        title="Love CP backdrops"
        hint="Plays behind the Love CP card on profiles. Each backdrop starts at its level and stays until the next one starts. SVGA (up to 25 MB) or a PNG/WebP picture."
      >
        <div className="space-y-3">
          {cpBackdrops.map((b, i) => {
            const until = cpBackdrops[i + 1] ? cpBackdrops[i + 1]!.fromLevel - 1 : cpMaxLevel;
            return (
              <div key={b.fromLevel} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line p-3">
                <ArtPreview svga={b.svga} label={`Love CP backdrop from level ${b.fromLevel}`} />
                <div className="min-w-32">
                  <p className="text-sm font-bold">{until > b.fromLevel ? `Lv.${b.fromLevel} – ${until}` : `Lv.${b.fromLevel}`}</p>
                  <p className="text-xs text-muted">starts at Lv.{b.fromLevel}</p>
                </div>
                <form action={uploadCpBackdrop} className="flex items-center gap-2">
                  <Hidden name="level" value={String(b.fromLevel)} />
                  <input name="svga" type="file" accept=".svga,image/png,image/webp,image/jpeg" required className={`${fileInput} w-56 text-xs file:h-7 file:text-xs`} aria-label={`New animation for the backdrop from level ${b.fromLevel}`} />
                  <button className={`${ghost} ${sm}`}>Replace</button>
                </form>
                <form action={moveCpBackdrop} className="flex items-center gap-2">
                  <Hidden name="from" value={String(b.fromLevel)} />
                  <label className="flex items-center gap-2 text-xs font-semibold text-muted">
                    Starts at level
                    <input name="to" type="number" min={1} max={cpMaxLevel} required defaultValue={b.fromLevel} className={`${input} h-8 w-16`} />
                  </label>
                  <button className={`${ghost} ${sm}`}>Move</button>
                </form>
                <form action={removeCpBackdrop}>
                  <Hidden name="level" value={String(b.fromLevel)} />
                  <button className="text-xs font-semibold text-muted hover:text-danger">Remove</button>
                </form>
              </div>
            );
          })}
          {!cpBackdrops.length && <p className="text-sm text-muted">No backdrops: every Love CP card shows its plain colour.</p>}
          <form action={uploadCpBackdrop} className="border-t border-line pt-5">
            <Section title="New backdrop" description="Starts at its level and runs until the next backdrop starts.">
              <Field label="Starts at level">
                <input name="level" type="number" min={1} max={cpMaxLevel} required placeholder="e.g. 5" className={input} />
              </Field>
              <Field label="Animation" hint="SVGA up to 25 MB, or a PNG/WebP picture">
                <input name="svga" type="file" accept=".svga,image/png,image/webp,image/jpeg" required className={fileInput} />
              </Field>
            </Section>
            <Actions>
              <button className={button}>Add backdrop</button>
            </Actions>
          </form>
        </div>
      </Card>

      {ITEM_KINDS.map(({ kind, title, hint }) => {
        const list = items.filter((i) => i.kind === kind);
        return (
          <Card key={kind} title={title} hint={hint}>
            <details className="mb-4 rounded-2xl border border-dashed border-line open:border-solid">
              <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-primary-strong">+ Add one</summary>
              <div className="border-t border-line px-4 py-5 sm:px-5">
                <SvipItemForm kind={kind} />
              </div>
            </details>
            {!list.length ? (
              <p className="text-sm text-muted">None yet.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {list.map((i) => (
                  <li key={i.id} className="rounded-xl border border-line p-3">
                    <div className="flex items-center gap-3">
                      <ArtPreview svga={i.svga} svg={i.svg} bubble={kind === "CHAT_BUBBLE" ? i.style : null} wide={kind === "CARD_DECOR"} label={i.name} />
                      <span className="min-w-0 flex-1 truncate font-semibold">{i.name}</span>
                      <Pill tone="gold">SVIP{i.minSvip}+</Pill>
                      {!i.enabled && <Pill>hidden</Pill>}
                    </div>
                    <details className="mt-2">
                      <summary className="cursor-pointer text-xs font-semibold text-primary-strong">Change design</summary>
                      <div className="mt-3 border-t border-line pt-4">
                        <SvipItemForm kind={kind} item={i} />
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}
    </>
  );
}

const COLOURS = { from: "Colour 1", to: "Colour 2", border: "Border", text: "Text" } as const;

function SvipItemForm({ kind, item }: { kind: Item["kind"]; item?: Item }) {
  const colour = { from: item?.style?.gradient?.[0] ?? "#FFC94D", to: item?.style?.gradient?.[1] ?? "#B45309", border: item?.style?.border ?? "#FFE29A", text: item?.style?.text ?? "#FFFFFF" };
  return (
    <form action={item ? updateSvipItem : createSvipItem}>
      <Hidden name="kind" value={kind} />
      {item && <Hidden name="itemId" value={item.id} />}
      <Section title="Details" description={item ? "The name members see." : "The name, and the lowest tier that can wear it."}>
        <Field label="Name">
          <input name="name" required maxLength={40} defaultValue={item?.name} className={input} />
        </Field>
        {!item && (
          <Field label="From tier">
            <select name="tier" defaultValue="1" className={input}>
              {TIERS.map((t) => (
                <option key={t} value={t}>
                  SVIP{t} and above
                </option>
              ))}
            </select>
          </Field>
        )}
      </Section>
      {kind === "CHAT_BUBBLE" && (
        <Section title="Colours" description="Text colour is always used. The others only show on a bubble with no artwork." cols={4}>
          {(Object.keys(COLOURS) as (keyof typeof COLOURS)[]).map((k) => (
            <Field key={k} label={COLOURS[k]}>
              <input name={k} type="color" defaultValue={colour[k]} className="h-10 w-20 cursor-pointer rounded-xl border border-line bg-surface p-1" />
            </Field>
          ))}
        </Section>
      )}
      <Section title="Artwork" description="SVGA, PNG or WebP.">
        <Field label={item ? "Replace artwork" : kind === "CHAT_BUBBLE" ? "Bubble artwork" : "Artwork"} hint={item ? "Leave empty to keep the current one." : undefined} wide>
          <input name="art" type="file" multiple accept=".svga,image/png,image/webp,image/jpeg" required={!item && kind !== "CHAT_BUBBLE"} className={fileInput} />
        </Field>
        {kind === "CARD_DECOR" && (
          <Field label="Card edge line" hint="% from the art's top where the card's top edge goes. Empty: found automatically.">
            <input name="edge" type="number" min={0} max={100} step={1} defaultValue={item?.style?.edge ?? ""} placeholder="Automatic" className={input} />
          </Field>
        )}
      </Section>
      {item && (
        <Section title="Availability">
          <Option name="enabled" label="Shown" hint="Untick to hide it from members." defaultChecked={item.enabled} />
        </Section>
      )}
      <Actions>
        <button className={item ? ghost : button}>{item ? "Save changes" : "Add"}</button>
      </Actions>
    </form>
  );
}
