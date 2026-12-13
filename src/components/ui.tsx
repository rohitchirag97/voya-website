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
