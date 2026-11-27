import Link from "next/link";
import type { ReactNode } from "react";

// Shared look for the public policy pages (Play Store links: privacy, terms, refunds, account deletion, child safety).
export const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@voyalive.tech";
export const UPDATED = "27 November 2026";

export function LegalPage({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-3">
        <Link href="/" className="text-sm font-semibold text-muted hover:text-ink">
          ← VoyaLive
        </Link>
        <h1 className="text-balance text-4xl font-extrabold tracking-tight">{title}</h1>
        <p className="text-sm text-muted">Last updated {UPDATED}</p>
        <div className="text-muted">{intro}</div>
      </header>
      <div className="flex flex-col gap-8 leading-relaxed">{children}</div>
      <LegalFooter />
    </main>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

export const List = ({ items }: { items: ReactNode[] }) => (
  <ul className="flex list-disc flex-col gap-2 pl-5">
    {items.map((it, i) => (
      <li key={i}>{it}</li>
    ))}
  </ul>
);

export const Mail = () => (
  <a href={`mailto:${supportEmail}`} className="font-semibold text-primary hover:underline">
    {supportEmail}
  </a>
);

export function LegalFooter() {
  const links = [
    ["/privacy", "Privacy"],
    ["/terms", "Terms"],
    ["/refund", "Refunds"],
    ["/delete-account", "Delete account"],
    ["/child-safety", "Child safety"],
  ];
  return (
    <nav className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-6 text-sm text-muted">
      {links.map(([href, label]) => (
        <Link key={href} href={href} className="hover:text-ink">
          {label}
        </Link>
      ))}
    </nav>
  );
}
