import Link from "next/link";
import type { ReactNode } from "react";
import { button, danger, Hidden, input, sm } from "@/components/ui";

export type Member = { userId: string; publicId: number; displayName: string | null };

// Who has a role or V tag, with links to manage them and give them items, a remove button each, and add-by-ID.
// `remove` renders the hidden fields its form needs; null hides the button (e.g. the owner, or yourself).
export function MemberList({ people, add, remove, removeAction, addAction, back }: {
  people: Member[];
  add?: ReactNode; // hidden fields for the add form; omit to hide adding
  remove: (m: Member) => ReactNode | null;
  removeAction: (f: FormData) => Promise<void>;
  addAction: (f: FormData) => Promise<void>;
  back: string;
}) {
  return (
    <div className="mt-4 space-y-2">
      <h3 className="text-sm font-semibold">People ({people.length})</h3>
      {people.length ? (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {people.map((m) => {
            const fields = remove(m);
            return (
              <li key={m.userId} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
                <span className="font-medium">{m.displayName ?? "No name"}</span>
                <span className="text-muted">ID {m.publicId}</span>
                <span className="ml-auto flex flex-wrap gap-2">
                  <Link href={`/admin?q=${m.publicId}`} className="self-center text-xs text-primary underline">Manage</Link>
                  <Link href={`/admin/grants?user=${m.publicId}`} className="self-center text-xs text-primary underline">Give items</Link>
                  {fields && (
                    <form action={removeAction}>
                      <Hidden name="back" value={back} />
                      <Hidden name="userId" value={m.userId} />
                      {fields}
                      <button className={`${danger} ${sm}`}>Remove</button>
                    </form>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted">Nobody yet.</p>
      )}
      {add && (
        <form action={addAction} className="flex flex-wrap items-center gap-2">
          <Hidden name="back" value={back} />
          {add}
          <input name="user" required minLength={3} maxLength={20} placeholder="User ID or Special ID" className={`${input} max-w-xs`} />
          <button className={`${button} ${sm}`}>Add</button>
        </form>
      )}
    </div>
  );
}
