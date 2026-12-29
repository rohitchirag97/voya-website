import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { button, Card, danger, first, Flash, fmt, ghost, Hidden, IdemKey, input, Pill, Section, sm, textarea } from "@/components/ui";
import { VTagMark } from "@/components/VTagMark";
import { api, can, requireMe, type StaffRole } from "@/lib/api";
import type { Country } from "./countries/page";
import { banUser, decideSeller, deductFromUser, mintCoins, setOfficialId, setSongUploader, setSpecialId, setStaffRole, setUserCountry, setVTags, unbanUser } from "../../actions";

type AdminUser = {
  userId: string;
  displayName: string | null;
  publicId: number;
  specialId: string | null;
  specialIdStyle?: string;
  phone: string | null;
  email: string | null; // the Google account's, saved from its next sign-in on
  googleLinked: boolean;
  badges: Owned[];
  items: Owned[]; // kind: "frame", "chat bubble", …
  songUploader: boolean;
  country?: string | null;
  staffRole: StaffRole | null;
  vTags?: string[];
  status: string;
  bannedUntil: string | null; // status BANNED: when it lifts (null = lifetime)
  banReason: string | null;
  coins: number | null;
  seller: { status: "PENDING" | "APPROVED" | "REJECTED"; balance: number; parentId: string | null } | null; // null: never applied
};

// The user deleted their own account (the server marks it banned with this reason so it can't be signed in to).
const deleted = (u: { status: string; banReason: string | null }) => u.status === "BANNED" && u.banReason === "Account deleted";

type Owned = { id: string; name: string; kind: string; expiresAt: string | null };
type Role = { id: string; name: string };
const BAN_LENGTHS = [
  ["24h", "24 hours"],
  ["3d", "3 days"],
  ["7d", "7 days"],
  ["1m", "1 month"],
  ["1y", "1 year"],
  ["life", "Lifetime"],
] as const;
// India time, e.g. "2 Nov 2026, 3:45 pm".
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

// Find a user, then (each with its access switch) set their staff role, Special ID, coin seller tag, seller coins or ban.
export default async function AdminUsers({ searchParams }: PageProps<"/admin">) {
  const me = await requireMe();
  if (!can(me, "users.view")) redirect("/dashboard");
  const sp = await searchParams;
  const q = first(sp.q).trim();
  // A bad search shows a message instead of the error page.
  const found = q ? await api<{ users: AdminUser[] }>("GET", `/admin/users?q=${encodeURIComponent(q)}`).catch(() => null) : { users: [] };
  const users = found?.users ?? [];
  const back = `/admin?q=${encodeURIComponent(q)}`;
  const owner = me.staffRole === "OWNER";
  const vTags = can(me, "users.vTag") ? (await api<{ vTags: { key: string; label: string; color: string }[] }>("GET", "/admin/v-tags")).vTags : [];
  const roles = can(me, "roles.assign") ? (await api<{ roles: Role[] }>("GET", "/admin/roles")).roles : null;
  const countries = (await api<{ countries: Country[] }>("GET", "/admin/countries").catch(() => ({ countries: [] }))).countries;
  const roleName = (id: string) => roles?.find((r) => r.id === id)?.name ?? id;

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Users &amp; roles</h1>
        <p className="mt-1 text-sm text-muted">
          Find someone, then use the tools your role allows. Staff roles and their access are set up in Roles.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error || (found ? undefined : "Search didn’t work. Use a profile ID, special ID, phone, email, or the start of a name (up to 40 characters).")} />

      <form className="flex max-w-xl gap-2" role="search">
        <input name="q" defaultValue={q} required placeholder="Profile ID, special ID, phone, email, or name" className={`${input} w-full max-w-md`} aria-label="Search users" />
        <button className={button}>Search</button>
      </form>

      {q && found && !users.length && <p className="text-sm text-muted">No users match “{q}”.</p>}

      <div className="space-y-4">
        {users.map((u) => {
          const seller = u.seller?.status === "APPROVED";
          const self = u.userId === me.userId;
          return (
            <Card
              key={u.userId}
              title={u.displayName ?? "(no name yet)"}
              hint={
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-mono">ID {u.publicId}</span>
                  {u.specialId && <Pill tone="gold">Special {u.specialId}</Pill>}
                  {u.staffRole && <Pill tone={u.staffRole === "OWNER" ? "gold" : "primary"}>{roleName(u.staffRole)}</Pill>}
                  {seller && <Pill tone="success">{u.seller?.parentId ? "Sub seller" : "Coin seller"}</Pill>}
                  {u.songUploader && <Pill tone="primary">Song uploader</Pill>}
                  {u.seller?.status === "PENDING" && <Pill>Seller application pending</Pill>}
                  {u.status !== "ACTIVE" && <Pill tone="danger">{deleted(u) ? "USER DATA DELETED" : u.status}</Pill>}
                  <span>· {fmt(u.coins ?? 0)} coins in main wallet</span>
                  {seller && <span>· {fmt(u.seller?.balance ?? 0)} in seller wallet</span>}
                </span>
              }
            >
              {/* Contact and what they own, for checking before taking anything back. */}
              <dl className="mb-6 grid gap-x-8 gap-y-3 rounded-2xl bg-bg p-4 text-sm sm:grid-cols-2">
                <Info label="Phone"><span className="font-mono">{u.phone ?? "—"}</span></Info>
                <Info label="Email">{u.email ?? (u.googleLinked ? "Google linked (shows after their next Google sign-in)" : "— (no Google account)")}</Info>
                <Info label="Country">
                  {can(me, "features.manage") && countries.length ? (
                    <form action={setUserCountry} className="flex gap-2">
                      <Hidden name="userId" value={u.userId} />
                      <Hidden name="back" value={back} />
                      <select name="country" required defaultValue={u.country ?? ""} aria-label="Country" className={input}>
                        {!u.country && <option value="">Not chosen yet</option>}
                        {countries.filter((c) => c.enabled || c.code === u.country).map((c) => (
                          <option key={c.code} value={c.code}>{c.name}</option>
                        ))}
                      </select>
                      <button className={`${ghost} ${sm}`}>Save</button>
                    </form>
                  ) : (
                    countries.find((c) => c.code === u.country)?.name ?? "Not chosen yet"
                  )}
                </Info>
                <Info label="Badges">{u.badges.length ? u.badges.map((b) => `${b.name}${b.expiresAt ? ` (until ${when(b.expiresAt)})` : ""}`).join(", ") : "—"}</Info>
                <Info label="Items">{u.items.length ? u.items.map((i) => `${i.name} ${i.kind}${i.expiresAt ? ` (until ${when(i.expiresAt)})` : ""}`).join(", ") : "—"}</Info>
              </dl>

              {(can(me, "users.specialId") || can(me, "users.vTag")) && (
                <Section title="Profile" description="How they show up in the app: their IDs and V tags." cols={3}>
                  {can(me, "users.specialId") && (
                    <Tool title="Special ID" hint="4–6 letters or numbers, with its design (the owner can change it in Style).">
                      <form action={setSpecialId} className="space-y-2">
                        <Hidden name="userId" value={u.userId} />
                        <Hidden name="back" value={back} />
                        <input name="specialId" defaultValue={u.specialId ?? ""} required pattern="[A-Za-z0-9]{4,6}" maxLength={6} autoCapitalize="characters" placeholder="e.g. 8888 or VIP88" aria-label="Special ID" className={`${input} w-full uppercase placeholder:normal-case`} />
                        <select name="style" defaultValue={u.specialIdStyle ?? "violet"} aria-label="Special ID design" className={`${input} w-full`}>
                          <option value="violet">🟣 Violet</option>
                          <option value="fire">🔥 Fire</option>
                          <option value="ice">🧊 Ice</option>
                        </select>
                        <button className={`${ghost} w-full`}>{u.specialId ? "Change Special ID" : "Give Special ID"}</button>
                      </form>
                      {u.specialId && (
                        <form action={setSpecialId}>
                          <Hidden name="userId" value={u.userId} />
                          <Hidden name="back" value={back} />
                          <Hidden name="specialId" value="" />
                          <button className={`${danger} ${sm} w-full`}>Remove {u.specialId}</button>
                        </form>
                      )}
                    </Tool>
                  )}
                  {can(me, "users.specialId") && (u.staffRole || u.publicId < 10000) && (
                    <Tool title="Official ID" hint="3 digits, staff only. Shown as a plain “ID 111”; the old ID stops working.">
                      {u.staffRole && (
                        <form action={setOfficialId} className="space-y-2">
                          <Hidden name="userId" value={u.userId} />
                          <Hidden name="back" value={back} />
                          <input name="officialId" defaultValue={u.publicId < 10000 ? u.publicId : ""} required pattern="[1-9][0-9]{2,3}" maxLength={4} inputMode="numeric" placeholder="e.g. 111 or 2026" aria-label="Official ID" className={`${input} w-full`} />
                          <button className={`${ghost} w-full`}>{u.publicId < 10000 ? "Change official ID" : "Give official ID"}</button>
                        </form>
                      )}
                      {u.publicId < 10000 && (
                        <form action={setOfficialId}>
                          <Hidden name="userId" value={u.userId} />
                          <Hidden name="back" value={back} />
                          <Hidden name="officialId" value="" />
                          <button className={`${danger} ${sm} w-full`}>Back to a 9-digit ID</button>
                        </form>
                      )}
                    </Tool>
                  )}
                  {can(me, "users.vTag") && (
                    <Tool title="V tags" hint="Tick any. The top ticked one shows on their picture.">
                      <form action={setVTags} className="space-y-3">
                        <Hidden name="userId" value={u.userId} />
                        <Hidden name="back" value={back} />
                        <div className="grid gap-2">
                          {vTags.map((t) => (
                            <label key={t.key} className="flex items-center gap-2 text-sm">
                              <input type="checkbox" name="vTags" value={t.key} defaultChecked={(u.vTags ?? []).includes(t.key)} className="h-4 w-4 accent-primary-strong" />
                              <VTagMark color={t.color} size={16} />
                              {t.label}
                            </label>
                          ))}
                          {!vTags.length && <span className="text-xs text-muted">No V tag types yet. Make them in V tags.</span>}
                        </div>
                        <button className={`${ghost} w-full`}>Save V tags</button>
                      </form>
                    </Tool>
                  )}
                </Section>
              )}

              {(roles || can(me, "sellers.manage") || can(me, "songs.manage")) && (
                <Section title="Access" description="What they're allowed to do: a staff role, selling coins, adding songs." cols={3}>
                  {roles && (
                    <Tool title="Staff role" hint={self ? "That’s you. To step down, make someone else the owner." : "Roles and their access are set up in Roles."}>
                      <form action={setStaffRole} className="space-y-2">
                        <Hidden name="userId" value={u.userId} />
                        <Hidden name="back" value={back} />
                        <select name="role" defaultValue={u.staffRole ?? ""} disabled={self || u.staffRole === "OWNER"} aria-label="Staff role" className={`${input} w-full`}>
                          <option value="">Regular user</option>
                          {roles
                            .filter((r) => r.id !== "OWNER" || owner)
                            .map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.id === "OWNER" ? "Owner (hand over ownership)" : r.name}
                              </option>
                            ))}
                        </select>
                        <button disabled={self} className={`${ghost} w-full disabled:opacity-50`}>Save role</button>
                      </form>
                    </Tool>
                  )}
                  {can(me, "sellers.manage") && (
                    <Tool title="Coin seller" hint={seller ? "They can sell coins from their seller wallet." : u.seller?.status === "PENDING" ? "They applied to sell coins." : "Not a coin seller."}>
                      <form action={decideSeller}>
                        <Hidden name="userId" value={u.userId} />
                        <Hidden name="back" value={back} />
                        <Hidden name="approve" value={String(!seller)} />
                        <button className={`${seller ? danger : ghost} w-full`}>{seller ? "Revoke seller" : u.seller?.status === "PENDING" ? "Approve application" : "Make coin seller"}</button>
                      </form>
                    </Tool>
                  )}
                  {can(me, "songs.manage") && (
                    <Tool title="Karaoke songs" hint="They sign in on this website with their mobile number and add songs. No staff role needed.">
                      <form action={setSongUploader}>
                        <Hidden name="userId" value={u.userId} />
                        <Hidden name="back" value={back} />
                        <Hidden name="on" value={String(!u.songUploader)} />
                        <button className={`${u.songUploader ? danger : ghost} w-full`}>{u.songUploader ? "Remove song uploading" : "Allow adding songs"}</button>
                      </form>
                    </Tool>
                  )}
                </Section>
              )}

              {(can(me, "users.deduct") || (seller && can(me, "coins.mint"))) && (
                <Section title="Coins and items" description="Take back what was sent by mistake, or top up a seller wallet." cols={3}>
                  {can(me, "users.deduct") && (
                    <Tool title="Take back" hint="Coins and/or one badge or item. They’re told why in Notices.">
                      <form action={deductFromUser} className="space-y-2">
                        <Hidden name="userId" value={u.userId} />
                        <Hidden name="back" value={back} />
                        <input name="amount" type="number" min={1} max={u.coins ?? 0} placeholder={`Coins (has ${fmt(u.coins ?? 0)})`} aria-label="Coins to take back" className={`${input} w-full`} />
                        <select name="item" defaultValue="" aria-label="Badge or item to take back" className={`${input} w-full`}>
                          <option value="">No badge or item</option>
                          {u.badges.map((b) => (
                            <option key={b.id} value={`badge:${b.id}`}>{b.name} ({b.kind === "MEDAL" ? "medal" : "badge"})</option>
                          ))}
                          {u.items.map((i) => (
                            <option key={i.id} value={`item:${i.id}`}>{i.name} ({i.kind})</option>
                          ))}
                        </select>
                        <textarea name="reason" required minLength={3} maxLength={300} rows={2} placeholder="Reason (they’ll see this)" aria-label="Reason" className={textarea} />
                        <button className={`${danger} w-full`}>Take back</button>
                      </form>
                    </Tool>
                  )}
                  {seller && can(me, "coins.mint") && (
                    <Tool title="Seller wallet" hint={`${fmt(u.seller?.balance ?? 0)} coins now. Add coins after they pay.`}>
                      <form action={mintCoins} className="space-y-2">
                        <Hidden name="userId" value={u.userId} />
                        <Hidden name="back" value={back} />
                        <IdemKey />
                        <input name="amount" type="number" min={1} required placeholder="Amount" aria-label="Coins to add" className={`${input} w-full`} />
                        <button className={`${button} w-full`}>Add coins</button>
                      </form>
                    </Tool>
                  )}
                </Section>
              )}

              {/* Ban / unban: not for staff (change their role first) or yourself. */}
              {!u.staffRole && !self && can(me, "users.ban") && (
                <Section title="Moderation" description="Banned people are signed out at once and see the reason when they try to sign in." cols={3}>
                  {deleted(u) ? (
                    <Tool title="User data deleted" hint="They deleted their account: the name, photo, phone and Google login were wiped, so it can't be signed in to or restored.">
                      <p className="text-sm text-muted">Nothing to do here.</p>
                    </Tool>
                  ) : u.status === "BANNED" ? (
                    <Tool title="Banned" hint={u.banReason ? `Reason: ${u.banReason}` : undefined}>
                      <form action={unbanUser} className="space-y-2">
                        <Hidden name="userId" value={u.userId} />
                        <Hidden name="back" value={back} />
                        <p className="text-sm">{u.bannedUntil ? <>Until <span className="font-semibold">{when(u.bannedUntil)}</span></> : <span className="font-semibold">For life</span>}</p>
                        <button className={`${ghost} w-full`}>Unban</button>
                      </form>
                    </Tool>
                  ) : (
                    <Tool title="Ban user">
                      <form action={banUser} className="space-y-2">
                        <Hidden name="userId" value={u.userId} />
                        <Hidden name="back" value={back} />
                        <select name="duration" defaultValue="24h" className={`${input} w-full`} aria-label="Ban length">
                          {BAN_LENGTHS.map(([v, label]) => (
                            <option key={v} value={v}>
                              {label}
                            </option>
                          ))}
                        </select>
                        <textarea name="reason" required minLength={3} maxLength={300} rows={2} placeholder="Reason (they’ll see this)" className={textarea} aria-label="Ban reason" />
                        <button className={`${danger} w-full`}>Ban</button>
                      </form>
                    </Tool>
                  )}
                </Section>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}

// One tool in a user's card: its name, a short line about it, and its form(s).
function Tool({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-line p-4">
      <div>
        <p className="text-[13px] font-semibold text-ink">{title}</p>
        {hint && <p className="mt-0.5 text-xs leading-relaxed text-muted">{hint}</p>}
      </div>
      <div className="mt-auto space-y-2">{children}</div>
    </div>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd className="mt-0.5 break-words">{children}</dd>
    </div>
  );
}
