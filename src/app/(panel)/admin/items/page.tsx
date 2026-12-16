import { redirect } from "next/navigation";
import { Actions, button, Card, danger, Field, fileInput, Flash, ghost, Hidden, input, Option, Pill, Section, sm } from "@/components/ui";
import { ArtPreview } from "@/components/ArtPreview";
import { api, can, requireMe } from "@/lib/api";
import { createItem, deleteBackground, updateItem } from "../../../actions";

type Kind = "BADGE" | "MEDAL" | "AVATAR_FRAME" | "CARD_DECOR" | "CHAT_BUBBLE" | "ENTRY_EFFECT" | "SEAT_SKIN" | "ROOM_BACKGROUND";
type Item = {
  kind: Kind;
  id: string;
  name: string;
  description: string;
  svg: string;
  svga: string | null;
  style: { gradient: string[]; border: string; text: string; edge?: number; locked?: string } | null;
  enabled: boolean;
  forPrize: boolean;
  forMall: boolean;
  internal: boolean;
  mallPrice?: number | null; // badges have none: they aren't sold
  mallDays?: number | null;
  exclusive?: boolean; // room backgrounds: who may use it
  minLevel?: number;
  minSvip?: number;
  isDefault?: boolean;
};

// A room background's rule, as the form's choice.
const accessOf = (i?: Item) => (!i || (!i.exclusive && !i.minLevel && !i.minSvip) ? "everyone" : i.exclusive ? "owned" : i.minLevel ? "level" : "svip");
const ACCESS_LABEL = { everyone: "Everyone", level: "From a level", svip: "SVIP tier and up", owned: "Owned only (event prize / Mall)" };

const KINDS: { kind: Kind; title: string; hint: string }[] = [
  { kind: "BADGE", title: "Badges", hint: "Shown on profiles. A square PNG/WebP (about 200 × 200), or an animated SVGA." },
  { kind: "MEDAL", title: "Medals", hint: "Like badges, in their own section: on the profile page, the profile card in rooms and beside the name in room chat. A square PNG/WebP (about 200 × 200), or an animated SVGA. Give them as event prizes or with Give to user." },
  { kind: "AVATAR_FRAME", title: "Avatar frames", hint: "Worn around the profile picture. Square PNG/WebP (about 400 × 400) with a clear middle (the photo fills the centre 70%), or an animated SVGA." },
  { kind: "CARD_DECOR", title: "Profile card decorations", hint: "The trim along the top of the profile card: drawn full width at its own shape, the edge line on the card's top edge (art above it rises over the card). SVGA or PNG/WebP, about 750 wide." },
  { kind: "CHAT_BUBBLE", title: "Chat bubbles", hint: "Pick the bubble's colours. Optional: a small corner picture (PNG/WebP, about 88 × 52)." },
  { kind: "ENTRY_EFFECT", title: "Entry effects", hint: "An SVGA animation that plays when the owner enters a room (Mounts in the Mall)." },
  { kind: "ROOM_BACKGROUND", title: "Room backgrounds", hint: "Full-screen pictures behind a room: portrait JPEG, PNG or WebP, about 1080 × 1920, up to 2 MB (no SVGA). Room owners pick them in Room settings > Background. Choose who can use each: everyone, from a level, an SVIP tier, or owned only (give it as an event prize or sell it in the Mall). Tick one as the default: every room shows it until its owner picks another. Own photos are for SVIP owners; when SVIP or an owned background runs out, the room goes back to the default." },
  { kind: "SEAT_SKIN", title: "Seat skins", hint: "The look of every seat in the owner's rooms: a square PNG/WebP (about 512 × 512) or SVGA. The person's picture covers the middle 74%, so decorate the outer ring; an empty seat shows the whole art. Add a locked version too." },
];

// Every item made here: an event prize (events pick from these) and/or a Mall item (sold in the app's Mall for its
// price; badges aren't sold). Only people who own one can wear it: won, given (Give to user), or bought. Owner and Admin only.
export default async function Items({ searchParams }: PageProps<"/admin/items">) {
  const me = await requireMe();
  if (!can(me, "items.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { items } = await api<{ items: Item[] }>("GET", "/admin/items");

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Items</h1>
        <p className="mt-1 text-sm text-muted">
          Badges, medals, frames, profile cards, chat bubbles, entry effects (mounts) and seat skins. Event prize: usable in events. Mall item: sold in the app&apos;s Mall for its price (set
          both; badges aren&apos;t sold). Internal only (e.g. staff frames): never a prize or in the Mall, only given by staff. Hover a picture to play it.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      {KINDS.map(({ kind, title, hint }) => {
        const list = items.filter((i) => i.kind === kind);
        return (
          <Card key={kind} id={kind} title={title} hint={hint}>
            <details className="mb-4 rounded-2xl border border-dashed border-line open:border-solid">
              <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-primary-strong">+ New {title.toLowerCase().replace(/s$/, "")}</summary>
              <div className="border-t border-line px-4 py-5 sm:px-5">
                <ItemForm kind={kind} />
              </div>
            </details>
            {!list.length ? (
              <p className="text-sm text-muted">None yet.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {list.map((i) => (
                  <li key={i.id} className="rounded-xl border border-line p-3">
                    <div className="flex items-center gap-3">
                      <Thumb item={i} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{i.name}</span>
                        {i.description && <span className="block truncate text-xs text-muted">{i.description}</span>}
                      </span>
                      <span className="flex flex-col items-end gap-1">
                        {i.isDefault && <Pill tone="primary">Default for every room</Pill>}
                        {i.kind === "ROOM_BACKGROUND" && !i.isDefault && accessOf(i) !== "owned" && <Pill>{accessOf(i) === "level" ? `Level ${i.minLevel}+` : accessOf(i) === "svip" ? `SVIP${i.minSvip}+` : "Everyone"}</Pill>}
                        {i.internal && <Pill tone="danger">Internal only</Pill>}
                        {i.forPrize && <Pill tone="gold">Event prize</Pill>}
                        {i.forMall && <Pill tone="primary">{i.mallPrice ? `Mall · ${i.mallPrice.toLocaleString("en-IN")} coins · ${i.mallDays ? `${i.mallDays} days` : "forever"}` : "Mall · no price yet"}</Pill>}
                        {!i.enabled && <Pill>hidden</Pill>}
                      </span>
                    </div>
                    {i.svga && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs font-semibold">Play animation</summary>
                        <iframe title={`${i.name} animation`} src={`/games/fx/preview.html?play=${encodeURIComponent("/" + i.svga)}`} loading="lazy" className="mt-2 h-72 w-full rounded-xl border border-line" />
                      </details>
                    )}
                    <details className="mt-2">
                      <summary className="cursor-pointer text-xs font-semibold text-primary-strong">Edit</summary>
                      <div className="mt-3 border-t border-line pt-4">
                        <ItemForm kind={kind} item={i} />
                      </div>
                    </details>
                    {kind === "ROOM_BACKGROUND" && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs font-semibold text-danger">Delete</summary>
                        <form action={deleteBackground} className="mt-2 flex flex-wrap items-center gap-3 rounded-xl border border-danger/20 bg-danger/5 p-3 text-xs text-muted">
                          <Hidden name="itemId" value={i.id} />
                          <Hidden name="name" value={i.name} />
                          <span className="min-w-0 flex-1">Gone for good: rooms using it switch to the default, and people who won or bought it lose it.</span>
                          <button className={`${danger} ${sm}`}>Delete {i.name}</button>
                        </form>
                      </details>
                    )}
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

// Hover (or tap) to play the animation or see the picture full size.
function Thumb({ item }: { item: Item }) {
  return <ArtPreview svga={item.svga} svg={item.svg} bubble={item.kind === "CHAT_BUBBLE" ? item.style : null} wide={item.kind === "CARD_DECOR"} label={item.name} />;
}

const COLOURS = { from: "Colour 1", to: "Colour 2", border: "Border", text: "Text" } as const;
const SELLABLE = (k: Kind) => k !== "BADGE" && k !== "MEDAL";

// One form for adding (no item) and editing, grouped by purpose: what it is, its art, who can use it, the Mall, and
// where it's offered.
function ItemForm({ kind, item }: { kind: Kind; item?: Item }) {
  const bubble = kind === "CHAT_BUBBLE";
  const bg = kind === "ROOM_BACKGROUND";
  const colour = { from: item?.style?.gradient?.[0] ?? "#08C9D9", to: item?.style?.gradient?.[1] ?? "#077F8C", border: item?.style?.border ?? "#FFFFFF", text: item?.style?.text ?? "#FFFFFF" };
  return (
    <form action={item ? updateItem : createItem}>
      <Hidden name="kind" value={kind} />
      {item && <Hidden name="itemId" value={item.id} />}

      <Section title="Details" description={kind === "BADGE" || kind === "MEDAL" ? "Name and the line shown when someone taps it." : "The name shown in My items and the Mall."}>
        <Field label="Name">
          <input name="name" required maxLength={40} defaultValue={item?.name} className={input} />
        </Field>
        {(kind === "BADGE" || kind === "MEDAL") && (
          <Field label="Description" hint="Shown when tapped">
            <input name="description" maxLength={120} defaultValue={item?.description} className={input} />
          </Field>
        )}
      </Section>

      {bubble && (
        <Section title="Colours" description="The bubble's fill, border and text." cols={4}>
          {(Object.keys(COLOURS) as (keyof typeof COLOURS)[]).map((k) => (
            <Field key={k} label={COLOURS[k]}>
              <input name={k} type="color" defaultValue={colour[k]} className="h-10 w-20 cursor-pointer rounded-xl border border-line bg-surface p-1" />
            </Field>
          ))}
        </Section>
      )}

      <Section
        title="Artwork"
        description={bg ? "Portrait JPEG, PNG or WebP, up to 2 MB." : "SVGA up to 25 MB, or PNG/WebP up to 2 MB. A picture and an SVGA together: the picture shows where animations can't play."}
      >
        {bg ? (
          <Field label={item ? "Replace picture" : "Picture"} hint={item ? "Leave empty to keep the current one." : undefined} wide>
            <input name="art" type="file" accept="image/png,image/webp,image/jpeg" required={!item} className={fileInput} />
          </Field>
        ) : (
          <Field label={item ? "Replace artwork" : bubble ? "Corner picture (optional)" : "Artwork"} hint={item ? "Leave empty to keep the current one." : bubble ? "About 88 × 52" : undefined} wide>
            <input name="art" type="file" multiple accept=".svga,image/png,image/webp,image/jpeg" required={!item && !bubble} className={fileInput} />
          </Field>
        )}
        {kind === "SEAT_SKIN" && (
          <Field label="Locked seat art (optional)" hint={item?.style?.locked ? "One is set. Choose a file to replace it." : "Empty: the normal art with a lock icon."} wide>
            <input name="lockedArt" type="file" accept=".svga,image/png,image/webp,image/jpeg" className={fileInput} />
          </Field>
        )}
        {kind === "CARD_DECOR" && (
          <Field label="Card edge line" hint="% from the art's top where the card's top edge goes. Empty: found automatically.">
            <input name="edge" type="number" min={0} max={100} step={1} defaultValue={item?.style?.edge ?? ""} placeholder="Automatic" className={input} />
          </Field>
        )}
      </Section>

      {bg && (
        <Section title="Who can use it" description="Room owners pick backgrounds in Room settings.">
          <Field label="Access">
            <select name="access" defaultValue={accessOf(item)} className={input}>
              {Object.entries(ACCESS_LABEL).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </Field>
          <Field label="Level or SVIP tier" hint="Only for “From a level” or “SVIP tier and up”">
            <input name="accessAt" type="number" min={1} max={1000} step={1} defaultValue={item?.minLevel || item?.minSvip || ""} placeholder="e.g. 50 or 3" className={input} />
          </Field>
          <Option name="isDefault" label="Default for every room" hint="Rooms that haven't picked one show this. Only one can be the default; everyone can use it." defaultChecked={item?.isDefault ?? false} wide />
        </Section>
      )}

      {SELLABLE(kind) && (
        <Section title="Mall" description="Leave the price empty to not sell it.">
          <Field label="Price" hint="Coins">
            <input name="mallPrice" type="number" min={1} step={1} defaultValue={item?.mallPrice ?? ""} placeholder="e.g. 5000" className={input} />
          </Field>
          <Field label="Lasts" hint="Days per purchase. Empty: forever">
            <input name="mallDays" type="number" min={1} max={3650} step={1} defaultValue={item?.mallDays ?? ""} placeholder="e.g. 30" className={input} />
          </Field>
        </Section>
      )}

      <Section title="Availability" description="Where it's offered.">
        <Option name="forPrize" label="Event prize" hint="Events can give it as a reward." defaultChecked={item ? item.forPrize : true} />
        <Option name="forMall" label="Mall item" hint="Sold in the Mall. Untick to stop selling: buyers keep theirs." defaultChecked={item?.forMall ?? false} />
        <Option name="internal" label="Internal only" hint="Never a prize or in the Mall. Only staff give it." defaultChecked={item?.internal ?? false} />
        {item && <Option name="enabled" label="Shown" hint="Untick to hide it everywhere, even from people who own it." defaultChecked={item.enabled} />}
      </Section>

      <Actions>
        <button className={item ? ghost : button}>{item ? "Save changes" : "Add"}</button>
      </Actions>
    </form>
  );
}
