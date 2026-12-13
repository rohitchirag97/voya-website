import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { button, Card, Flash, ghost, Hidden, input, Pill } from "@/components/ui";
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
            <details className="mb-4 rounded-xl border border-dashed border-line">
              <summary className="cursor-pointer px-3 py-2 text-sm font-semibold text-primary-strong">New {title.toLowerCase().replace(/s$/, "")}</summary>
              <div className="px-3 pb-3">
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
                      <summary className="cursor-pointer text-xs font-semibold">Edit</summary>
                      <div className="pt-2">
                        <ItemForm kind={kind} item={i} />
                      </div>
                    </details>
                    {kind === "ROOM_BACKGROUND" && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs font-semibold text-danger">Delete</summary>
                        <form action={deleteBackground} className="flex flex-wrap items-center gap-2 pt-2 text-xs text-muted">
                          <Hidden name="itemId" value={i.id} />
                          <Hidden name="name" value={i.name} />
                          Gone for good: rooms using it switch to the default, and people who won or bought it lose it.
                          <button className="rounded-lg bg-danger px-3 py-1.5 font-semibold text-white">Delete {i.name}</button>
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

function ItemForm({ kind, item }: { kind: Kind; item?: Item }) {
  return (
    <form action={item ? updateItem : createItem} className="grid gap-3 sm:grid-cols-2">
      <Hidden name="kind" value={kind} />
      {item && <Hidden name="itemId" value={item.id} />}
      <Field label="Name">
        <input name="name" required maxLength={40} defaultValue={item?.name} className={input} />
      </Field>
      {kind === "BADGE" || kind === "MEDAL" ? (
        <Field label="Description (shown when tapped)">
          <input name="description" maxLength={120} defaultValue={item?.description} className={input} />
        </Field>
      ) : (
        <span />
      )}
      {kind === "CHAT_BUBBLE" && (
        <div className="flex flex-wrap gap-4 sm:col-span-2">
          {(
            [
              ["from", "Colour 1", item?.style?.gradient[0] ?? "#08C9D9"],
              ["to", "Colour 2", item?.style?.gradient[1] ?? "#077F8C"],
              ["border", "Border", item?.style?.border ?? "#FFFFFF"],
              ["text", "Text", item?.style?.text ?? "#FFFFFF"],
            ] as const
          ).map(([name, label, value]) => (
            <Field key={name} label={label}>
              <input name={name} type="color" defaultValue={value} className="h-10 w-16 cursor-pointer rounded-lg border border-line" />
            </Field>
          ))}
        </div>
      )}
      {kind === "CARD_DECOR" && (
        <Field label="Card edge line (optional): % from the art's top where the card's top edge goes. Leave empty: the app finds the trim itself">
          <input name="edge" type="number" min={0} max={100} step={1} defaultValue={item?.style?.edge ?? ""} placeholder="Automatic" className={input} />
        </Field>
      )}
      {kind === "ROOM_BACKGROUND" ? (
        <>
          <Field label={`${item ? "Replace picture" : "Picture"}: JPEG, PNG or WebP, portrait, up to 2 MB`}>
            <input name="art" type="file" accept="image/png,image/webp,image/jpeg" required={!item} className="text-sm" />
          </Field>
          <Field label="Who can use it">
            <select name="access" defaultValue={accessOf(item)} className={input}>
              {Object.entries(ACCESS_LABEL).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </Field>
          <Field label="Level or SVIP tier it needs (only for those two choices)">
            <input name="accessAt" type="number" min={1} max={1000} step={1} defaultValue={item?.minLevel || item?.minSvip || ""} placeholder="e.g. 50 or 3" className={input} />
          </Field>
          <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2" title="Every room shows it until its owner picks another. Only one is the default: ticking this moves it here. Everyone can use it.">
            <input type="checkbox" name="isDefault" defaultChecked={item?.isDefault ?? false} className="h-4 w-4 accent-primary-strong" /> Default for every room (rooms that haven&apos;t picked one show this)
          </label>
        </>
      ) : (
        <Field label={`${item ? "Replace artwork" : "Artwork"}: SVGA, PNG or WebP${kind === "CHAT_BUBBLE" ? " (optional corner art)" : ""}`}>
          <input name="art" type="file" multiple accept=".svga,image/png,image/webp,image/jpeg" required={!item && kind !== "CHAT_BUBBLE"} className="text-sm" />
          <span className="text-xs font-normal text-muted">One file, or a picture and an SVGA together (the picture is shown where animations can&apos;t play). Pictures up to 2 MB, SVGA up to 25 MB.</span>
        </Field>
      )}
      {kind === "SEAT_SKIN" && (
        <Field label={`Locked seat art (optional${item?.style?.locked ? ", one is set: choose a file to replace it" : ""}): SVGA, PNG or WebP. Empty: the normal art with a lock icon`}>
          <input name="lockedArt" type="file" accept=".svga,image/png,image/webp,image/jpeg" className="text-sm" />
        </Field>
      )}
      {kind !== "BADGE" && kind !== "MEDAL" && (
        <>
          <Field label="Mall price (coins). Empty: not for sale">
            <input name="mallPrice" type="number" min={1} step={1} defaultValue={item?.mallPrice ?? ""} placeholder="e.g. 5000" className={input} />
          </Field>
          <Field label="Lasts (days) per purchase. Empty: forever">
            <input name="mallDays" type="number" min={1} max={3650} step={1} defaultValue={item?.mallDays ?? ""} placeholder="e.g. 30" className={input} />
          </Field>
        </>
      )}
      <div className="flex flex-wrap items-center gap-4 text-sm font-semibold sm:col-span-2">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="forPrize" defaultChecked={item ? item.forPrize : true} className="h-4 w-4 accent-primary-strong" /> Event prize
        </label>
        <label className="flex items-center gap-2" title="Sold in the Mall. Untick to stop selling it: people who bought it keep it until their time runs out.">
          <input type="checkbox" name="forMall" defaultChecked={item?.forMall ?? false} className="h-4 w-4 accent-primary-strong" /> Mall item (untick: off sale, buyers keep it)
        </label>
        <label className="flex items-center gap-2" title="Never an event prize or sold in the Mall. Only given by staff: Give to user, or a role's badge/frame.">
          <input type="checkbox" name="internal" defaultChecked={item?.internal ?? false} className="h-4 w-4 accent-primary-strong" /> Internal only (staff gives it)
        </label>
        {item && (
          <label className="flex items-center gap-2">
            <input type="checkbox" name="enabled" defaultChecked={item.enabled} className="h-4 w-4 accent-primary-strong" /> Shown (unticked: hidden everywhere, even from people who own it)
          </label>
        )}
        <button className={`${item ? ghost : button} ml-auto`}>{item ? "Save" : "Add"}</button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold">
      {label}
      {children}
    </label>
  );
}
