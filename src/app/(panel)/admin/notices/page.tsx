import { redirect } from "next/navigation";
import { Actions, button, Card, danger, Field, fileInput, Flash, Hidden, input, ist, Option, Pill, Section, textarea } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { createNotice, deleteNotice, updateNotice } from "../../../actions";

type HomeTab = "BOTH" | "LIVE" | "ROOMS";
type Notice = {
  id: string;
  title: string;
  body: string;
  imageUrl: string | null;
  page?: "salary" | null;
  color: string;
  startsAt: string;
  endsAt: string;
  published: boolean;
  inInbox: boolean;
  inCarousel: boolean;
  homeTab: HomeTab;
  sortOrder: number;
};
const TAB_LABEL: Record<HomeTab, string> = { BOTH: "Live and Rooms tabs", LIVE: "Live tab", ROOMS: "Rooms tab" };
const local = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3_600_000).toISOString().slice(0, 16);
const phase = (n: Notice, now = Date.now()) =>
  !n.published ? "draft" : now < Date.parse(n.startsAt) ? "upcoming" : !n.inCarousel ? "sent" : now < Date.parse(n.endsAt) ? "live" : "ended";
const TONE = { draft: "muted", upcoming: "gold", sent: "success", live: "success", ended: "primary" } as const;

// Notices: announcements (hiring, requirements, news) in the app's home carousel between their times, on the tab
// chosen, and optionally under the inbox Notices tile. Owner and Admin only, like events.
export default async function Notices({ searchParams }: PageProps<"/admin/notices">) {
  const me = await requireMe();
  if (!can(me, "notices.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { notices } = await api<{ notices: Notice[] }>("GET", "/admin/notices");

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Notices</h1>
        <p className="mt-1 text-sm text-muted">
          Send an announcement, event or update news to everyone&apos;s inbox (the Notices tile, with an unread count), and if you like as a banner in the
          app&apos;s home carousel while it&apos;s live. Tapping opens the full text with the image at the top. With no image the app draws one in your colour.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="New notice" hint="Times are India time.">
        <NoticeForm action={createNotice} submit="Save notice" />
      </Card>

      <section className="space-y-3">
        {!notices.length && <p className="text-sm text-muted">No notices yet.</p>}
        {notices.map((n) => (
          <details key={n.id} className="rounded-3xl border border-line bg-surface shadow-[0_10px_30px_-18px_rgb(76_29_149/0.35)]">
            <summary className="flex cursor-pointer flex-wrap items-center gap-3 px-4 py-3">
              {n.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- served by the API, not part of the site build
                <img src={`/${n.imageUrl}`} alt="" width={112} height={40} className="h-10 w-28 rounded-lg object-cover" />
              ) : (
                <span className="flex h-10 w-28 items-center justify-center rounded-lg bg-night text-xs font-semibold text-white" style={{ boxShadow: `inset 0 0 18px ${n.color}` }}>
                  Drawn slide
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{n.title}</span>
                <span className="block text-xs text-muted">
                  {n.inCarousel ? `${ist(n.startsAt)} to ${ist(n.endsAt)}. Banner on ${TAB_LABEL[n.homeTab]}${n.inInbox ? ", inbox too" : ""}` : `${ist(n.startsAt)}. Inbox only`}
                </span>
              </span>
              <Pill tone={TONE[phase(n)]}>{phase(n)}</Pill>
            </summary>
            <div className="border-t border-line px-4 py-5 sm:px-6">
              <NoticeForm action={updateNotice} submit="Save" n={n} />
              <form action={deleteNotice} className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger/5 p-3">
                <Hidden name="id" value={n.id} />
                <span className="text-xs text-muted">Deleting removes it from the carousel and every inbox.</span>
                <button className={danger}>Delete notice</button>
              </form>
            </div>
          </details>
        ))}
      </section>
    </>
  );
}

// Grouped: what it says, how it looks, when it runs, and where it shows.
function NoticeForm({ action, submit, n }: { action: (f: FormData) => Promise<void>; submit: string; n?: Notice }) {
  return (
    <form action={action}>
      {n && <Hidden name="id" value={n.id} />}
      <Section title="Message" description="The inbox lists the title; tapping opens the full text." cols={1}>
        <Field label="Title">
          <input name="title" required maxLength={80} defaultValue={n?.title} className={input} />
        </Field>
        <Field label="Full text">
          <textarea name="body" maxLength={4000} rows={5} defaultValue={n?.body} className={textarea} />
        </Field>
      </Section>
      <Section title="Look" description="The image shows at the top of the notice (and is the banner). With no image, the app draws one in the colour.">
        <Field label={n?.imageUrl ? "Replace header image" : "Header image (optional)"} hint="Wide, about 2.8 : 1. PNG, JPEG or WebP, up to 2 MB." wide>
          <input name="file" type="file" accept="image/png,image/jpeg,image/webp" className={fileInput} />
        </Field>
        <Field label="Colour">
          <input name="color" type="color" defaultValue={n?.color ?? "#08C9D9"} className="h-10 w-20 cursor-pointer rounded-xl border border-line bg-surface p-1" />
        </Field>
        <Field label="Banner opens" hint="A designed page opens from the home banner. The inbox still shows the text.">
          <select name="page" defaultValue={n?.page ?? ""} className={input}>
            <option value="">This notice&apos;s text</option>
            <option value="salary">New Year salary page</option>
          </select>
        </Field>
        {n?.imageUrl && <Option name="removeImage" label="Remove image" hint="Use the drawn slide instead." />}
      </Section>
      <Section title="Schedule" description="India time. It reaches inboxes at the start time. The end time only stops the banner (empty: 30 days).">
        <Field label="Starts">
          <input name="startsAt" type="datetime-local" required defaultValue={local(n?.startsAt ?? new Date().toISOString())} className={input} />
        </Field>
        <Field label="Ends">
          <input name="endsAt" type="datetime-local" defaultValue={n && local(n.endsAt)} className={input} />
        </Field>
      </Section>
      <Section title="Where it shows" description="Everyone's inbox, a home banner, or both.">
        <Field label="Home tab">
          <select name="homeTab" defaultValue={n?.homeTab ?? "BOTH"} className={input}>
            <option value="BOTH">Live and Rooms tabs</option>
            <option value="LIVE">Live tab only</option>
            <option value="ROOMS">Rooms tab only</option>
          </select>
        </Field>
        <Field label="Order" hint="Lower shows first">
          <input name="sortOrder" inputMode="numeric" pattern="[0-9]+" defaultValue={n?.sortOrder ?? 0} className={input} />
        </Field>
        <Option name="published" label="Published" hint="Unticked: a draft only staff see." defaultChecked={n?.published ?? false} />
        <Option name="inInbox" label="In everyone's inbox" hint="Listed under the Notices tile, with an unread count." defaultChecked={n?.inInbox ?? true} />
        <Option name="inCarousel" label="Show as a home banner" hint="In the home carousel between the times, on the tab picked above." defaultChecked={n?.inCarousel ?? false} />
      </Section>
      <Actions>
        <button className={button}>{submit}</button>
      </Actions>
    </form>
  );
}
