import type { ReactNode } from "react";

// Small server-rendered building blocks for the panel. No client JS.

export const fmt = (n: number) => n.toLocaleString("en-IN");
// A date and time in India time, e.g. "31 Oct 2026, 7:00 pm".
export const ist = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export const input =
  "h-10 rounded-xl border border-line bg-[#fbfaff] px-3 text-sm outline-none transition focus:border-violet focus:bg-surface focus:ring-4 focus:ring-violet/15 placeholder:text-muted";
export const button =
  "h-10 rounded-xl bg-linear-to-r from-primary-strong to-violet px-4 text-sm font-semibold text-white shadow-md shadow-violet/25 transition hover:shadow-lg hover:shadow-violet/30 hover:brightness-110 active:scale-[0.98] disabled:opacity-50 disabled:shadow-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet/30";
export const ghost =
  "h-10 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-violet-deep transition hover:border-violet/40 hover:bg-[#f5f1ff] active:scale-[0.98] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet/20";
export const danger =
  "h-10 rounded-xl border border-danger/30 bg-surface px-4 text-sm font-semibold text-danger transition hover:bg-danger/5 active:scale-[0.98] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger/20";

export const textarea = `${input} h-auto w-full py-2.5 leading-relaxed`;
// Native file picker, styled: a soft button on the left, the chosen file's name beside it.
export const fileInput =
  "block w-full cursor-pointer rounded-xl border border-dashed border-line bg-[#fbfaff] p-1.5 text-sm text-muted transition hover:border-violet/50 file:mr-3 file:h-8 file:cursor-pointer file:rounded-lg file:border-0 file:bg-violet/10 file:px-3 file:text-sm file:font-semibold file:text-violet-deep hover:file:bg-violet/15";
// Small buttons for inline rows (tables, lists). Important (!), so it wins over the button's own size.
export const sm = "h-8! rounded-lg! px-3! text-xs!";

// ---------- forms ----------
// Every panel form is built from these, so they all look the same: Sections (what a group of fields is for), Fields
// (label, control, short hint), Options (a tick with its explanation) and one Actions row at the bottom.

// A group of fields with one purpose. In a wide box: title and description on the left, fields on the right. Sizes
// follow the box it sits in (container queries), so the same form works full width and in a half-width card.
export function Section({ title, description, children, cols = 2 }: { title: string; description?: ReactNode; children: ReactNode; cols?: 1 | 2 | 3 | 4 }) {
  const grid = { 1: "", 2: "@md:grid-cols-2", 3: "@md:grid-cols-2 @2xl:grid-cols-3", 4: "@md:grid-cols-2 @2xl:grid-cols-4" }[cols];
  return (
    <fieldset className="@container min-w-0 border-t border-line py-5 first-of-type:border-t-0 first-of-type:pt-0">
      <legend className="sr-only">{title}</legend>
      <div className="grid gap-x-8 gap-y-3 @3xl:grid-cols-[200px_minmax(0,1fr)]">
        <div aria-hidden>
          <p className="text-sm font-bold text-ink">{title}</p>
          {description && <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>}
        </div>
        <div className={`@container grid min-w-0 content-start gap-4 ${grid}`}>{children}</div>
      </div>
    </fieldset>
  );
}

// A labelled control. `wide`: takes the whole row of its Section.
export function Field({ label, hint, children, wide }: { label: string; hint?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 ${wide ? "col-span-full" : ""}`}>
      <span className="text-[13px] font-semibold text-ink">{label}</span>
      <span className="contents [&>input:not([type=color])]:w-full [&>select]:w-full">{children}</span>
      {hint && <span className="text-xs leading-relaxed text-muted">{hint}</span>}
    </label>
  );
}

// A tick box with a title and what it does. Highlights when ticked.
export function Option({ name, label, hint, defaultChecked, value, wide, title }: { name: string; label: string; hint?: ReactNode; defaultChecked?: boolean; value?: string; wide?: boolean; title?: string }) {
  return (
    <label
      title={title}
      className={`flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface p-3 transition hover:border-violet/40 has-checked:border-violet/50 has-checked:bg-violet/5 ${wide ? "col-span-full" : ""}`}
    >
      <input type="checkbox" name={name} value={value} defaultChecked={defaultChecked} className="mt-0.5 h-4 w-4 shrink-0 accent-primary-strong" />
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-xs leading-relaxed text-muted">{hint}</span>}
      </span>
    </label>
  );
}

// The buttons at the end of a form, with an optional note on the left.
export function Actions({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
      {note && <p className="mr-auto text-xs text-muted">{note}</p>}
      {children}
    </div>
  );
}

// The result of the last form action, carried in the URL (?ok= / ?error=).
export function Flash({ ok, error }: { ok?: string | string[]; error?: string | string[] }) {
  if (error)
    return (
      <p role="alert" className="flex items-start gap-2.5 rounded-2xl border border-danger/25 bg-danger/5 px-4 py-3 text-sm font-medium text-danger">
        <span aria-hidden className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-danger text-xs font-bold text-white">!</span>
        {String(error)}
      </p>
    );
  if (ok)
    return (
      <p role="status" className="flex items-start gap-2.5 rounded-2xl border border-success/25 bg-success/5 px-4 py-3 text-sm font-medium text-success">
        <span aria-hidden className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-success text-xs font-bold text-white">✓</span>
        {String(ok)}
      </p>
    );
  return null;
}

export function Card({ title, hint, children, id }: { title: string; hint?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section
      id={id}
      className="relative scroll-mt-20 overflow-hidden rounded-3xl border border-line bg-surface p-5 shadow-[0_10px_30px_-18px_rgb(76_29_149/0.35)] sm:p-6"
    >
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-primary via-violet to-pink opacity-80" />
      <h2 className="flex items-center gap-2 text-base font-bold text-violet-deep">
        <span aria-hidden className="h-4 w-1.5 rounded-full bg-linear-to-b from-violet to-primary" />
        {title}
      </h2>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

// A fresh key per rendered form: submitting the same form twice moves coins once (the API rejects a repeated key).
export const IdemKey = () => <input type="hidden" name="key" value={crypto.randomUUID()} />;

export const Hidden = ({ name, value }: { name: string; value: string }) => <input type="hidden" name={name} value={value} />;

export function Pill({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "primary" | "gold" | "success" | "danger" }) {
  const tones = {
    muted: "bg-[#f1eef8] text-[#6d5a99] ring-[#e4def3]",
    primary: "bg-primary/10 text-primary-strong ring-primary/25",
    gold: "bg-gold/10 text-[#b45309] ring-gold/25",
    success: "bg-success/10 text-[#047857] ring-success/25",
    danger: "bg-danger/10 text-danger ring-danger/25",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tones[tone]}`}>{children}</span>;
}

export const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
