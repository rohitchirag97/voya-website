import { redirect } from "next/navigation";
import { button, Card, danger, first, Flash, fmt, ghost, Hidden, IdemKey, input, Pill } from "@/components/ui";
import { api, can, requireMe, type StaffRole } from "@/lib/api";
import { banUser, decideSeller, mintCoins, setOfficialId, setSongUploader, setSpecialId, setStaffRole, setVTag, unbanUser } from "../../actions";

// Same list as the server's lib/vTags.ts.
const V_TAGS = [
  { key: "VERIFIED", label: "🔵 Verified" },
  { key: "SINGER", label: "🩷 Verified Singer" },
  { key: "HOST", label: "🟣 Verified Host" },
  { key: "CREATOR", label: "🟢 Verified Creator" },
  { key: "STAR", label: "🟡 Verified Star" },
];

type AdminUser = {
  userId: string;
  displayName: string | null;
  publicId: number;
  specialId: string | null;
  specialIdStyle?: string;
  songUploader: boolean;
  staffRole: StaffRole | null;
  vTag: string | null;
  status: string;
  bannedUntil: string | null; // status BANNED: when it lifts (null = lifetime)
  banReason: string | null;
  coins: number | null;
  seller: { status: "PENDING" | "APPROVED" | "REJECTED"; balance: number; parentId: string | null } | null; // null: never applied
};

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
  const roles = can(me, "roles.assign") ? (await api<{ roles: Role[] }>("GET", "/admin/roles")).roles : null;
  const roleName = (id: string) => roles?.find((r) => r.id === id)?.name ?? id;

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Users &amp; roles</h1>
        <p className="mt-1 text-sm text-muted">
          Find someone, then use the tools your role allows. Staff roles and their access are set up in Roles.
        </p>
      </div>
      <Flash ok={sp.ok} error={sp.error || (found ? undefined : "Search didn’t work. Use a profile ID, special ID, or the start of a name (up to 40 characters).")} />

      <form className="flex gap-2">
        <input name="q" defaultValue={q} required placeholder="Profile ID, special ID, or name" className={`${input} w-full max-w-md`} aria-label="Search users" />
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
                  {u.status !== "ACTIVE" && <Pill tone="danger">{u.status}</Pill>}
                  <span>· {fmt(u.coins ?? 0)} coins in main wallet</span>
                  {seller && <span>· {fmt(u.seller?.balance ?? 0)} in seller wallet</span>}
                </span>
              }
            >
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {roles && (
                  <form action={setStaffRole} className="space-y-2">
                    <Hidden name="userId" value={u.userId} />
                    <Hidden name="back" value={back} />
                    <label className="block text-xs font-semibold text-muted">
                      Staff role
                      <div className="mt-1.5 flex gap-2">
                        <select name="role" defaultValue={u.staffRole ?? ""} disabled={self || u.staffRole === "OWNER"} className={`${input} w-full`}>
                          <option value="">Regular user</option>
                          {roles
                            .filter((r) => r.id !== "OWNER" || owner)
                            .map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.id === "OWNER" ? "Owner (hand over ownership)" : r.name}
                              </option>
                            ))}
                        </select>
                        <button disabled={self} className={ghost}>Save</button>
                      </div>
                    </label>
                    {self && <p className="text-xs text-muted">That’s you. To step down, make someone else the owner.</p>}
                  </form>
                )}

                {can(me, "users.vTag") && (
                  <form action={setVTag}>
                    <Hidden name="userId" value={u.userId} />
                    <Hidden name="back" value={back} />
                    <label className="block text-xs font-semibold text-muted">
                      V tag (verification, shown next to their name)
                      <div className="mt-1.5 flex gap-2">
                        <select name="vTag" defaultValue={u.vTag ?? ""} className={`${input} min-w-0 flex-1`}>
                          <option value="">None</option>
                          {V_TAGS.map((t) => (
                            <option key={t.key} value={t.key}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                        <button className={ghost}>Save</button>
                      </div>
                    </label>
                  </form>
                )}

                {can(me, "users.specialId") && (
                <div className="space-y-2">
                  <form action={setSpecialId}>
                    <Hidden name="userId" value={u.userId} />
                    <Hidden name="back" value={back} />
                    <label className="block text-xs font-semibold text-muted">
                      Special ID (4–6 letters or numbers)
                      <div className="mt-1.5 flex gap-2">
                        <input name="specialId" defaultValue={u.specialId ?? ""} required pattern="[A-Za-z0-9]{4,6}" maxLength={6} autoCapitalize="characters" placeholder="e.g. 8888 or VIP88" className={`${input} min-w-0 flex-1 uppercase`} />
                        <button className={ghost}>{u.specialId ? "Change" : "Give"}</button>
                      </div>
                    </label>
                    {/* The badge's colour in the app: its own row, so the ID box keeps its width. */}
                    <label className="mt-2 block text-xs font-semibold text-muted">
                      Design
                      <select name="style" defaultValue={u.specialIdStyle ?? "purple"} className={`${input} mt-1.5 w-full`}>
                        <option value="blue">🔵 Diamond Blue</option>
                        <option value="purple">🟣 Purple</option>
                        <option value="black">⚫ Black</option>
                        <option value="red">🔴 Red</option>
                        <option value="green">🟢 Green</option>
                      </select>
                    </label>
                  </form>
                  {u.specialId && (
                    <form action={setSpecialId}>
                      <Hidden name="userId" value={u.userId} />
                      <Hidden name="back" value={back} />
                      <Hidden name="specialId" value="" />
                      <button className={`${danger} h-8 px-3 text-xs`}>Remove special ID {u.specialId}</button>
                    </form>
                  )}
                  {u.staffRole && (
                    <form action={setOfficialId}>
                      <Hidden name="userId" value={u.userId} />
                      <Hidden name="back" value={back} />
                      <label className="block text-xs font-semibold text-muted">
                        Official ID (3 digits, staff only)
                        <div className="mt-1.5 flex gap-2">
                          <input name="officialId" defaultValue={u.publicId < 1000 ? u.publicId : ""} required pattern="[1-9][0-9]{2}" maxLength={3} inputMode="numeric" placeholder="e.g. 111 or 999" className={`${input} w-full`} />
                          <button className={ghost}>{u.publicId < 1000 ? "Change" : "Give"}</button>
                        </div>
                      </label>
                      <p className="mt-1 text-xs text-muted">Shown as a plain “ID 111”, not the gold Special ID. The old ID stops working.</p>
                    </form>
                  )}
                  {u.publicId < 1000 && (
                    <form action={setOfficialId}>
                      <Hidden name="userId" value={u.userId} />
                      <Hidden name="back" value={back} />
                      <Hidden name="officialId" value="" />
                      <button className={`${danger} h-8 px-3 text-xs`}>Back to a 9-digit ID</button>
                    </form>
                  )}
                </div>
                )}

                {can(me, "sellers.manage") && (
                <form action={decideSeller} className="space-y-2">
                  <Hidden name="userId" value={u.userId} />
                  <Hidden name="back" value={back} />
                  <Hidden name="approve" value={String(!seller)} />
                  <p className="text-xs font-semibold text-muted">Coin seller tag</p>
                  <button className={seller ? danger : ghost}>{seller ? "Revoke seller" : u.seller?.status === "PENDING" ? "Approve application" : "Make coin seller"}</button>
                </form>
                )}

                {can(me, "songs.manage") && (
                <form action={setSongUploader} className="space-y-2">
                  <Hidden name="userId" value={u.userId} />
                  <Hidden name="back" value={back} />
                  <Hidden name="on" value={String(!u.songUploader)} />
                  <p className="text-xs font-semibold text-muted">Karaoke songs</p>
                  <button className={u.songUploader ? danger : ghost}>{u.songUploader ? "Remove song uploading" : "Allow adding songs"}</button>
                  <p className="text-xs text-muted">They sign in on this website with their mobile number and add songs. No staff role needed.</p>
                </form>
                )}

                {/* Ban / unban: not for staff (change their role first) or yourself. */}
                {!u.staffRole && !self && can(me, "users.ban") && (
                  u.status === "BANNED" ? (
                    <form action={unbanUser} className="space-y-2">
                      <Hidden name="userId" value={u.userId} />
                      <Hidden name="back" value={back} />
                      <p className="text-xs font-semibold text-muted">Banned</p>
                      <p className="text-sm">
                        {u.bannedUntil ? <>Until <span className="font-semibold">{when(u.bannedUntil)}</span></> : <span className="font-semibold">For life</span>}
                        {u.banReason && <span className="block text-muted">Reason: {u.banReason}</span>}
                      </p>
                      <button className={ghost}>Unban</button>
                    </form>
                  ) : (
                    <form action={banUser} className="space-y-2">
                      <Hidden name="userId" value={u.userId} />
                      <Hidden name="back" value={back} />
                      <label className="block text-xs font-semibold text-muted">
                        Ban user
                        <select name="duration" defaultValue="24h" className={`${input} mt-1.5 w-full`} aria-label="Ban length">
                          {BAN_LENGTHS.map(([v, label]) => (
                            <option key={v} value={v}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <textarea name="reason" required minLength={3} maxLength={300} rows={2} placeholder="Reason (they’ll see this)" className={`${input} h-auto w-full py-2`} aria-label="Ban reason" />
                      <button className={danger}>Ban</button>
                    </form>
                  )
                )}

                {seller && can(me, "coins.mint") && (
                  <form action={mintCoins} className="space-y-2">
                    <Hidden name="userId" value={u.userId} />
                    <Hidden name="back" value={back} />
                    <IdemKey />
                    <label className="block text-xs font-semibold text-muted">
                      Add coins to seller wallet
                      <div className="mt-1.5 flex gap-2">
                        <input name="amount" type="number" min={1} required placeholder="Amount" className={`${input} w-full`} />
                        <button className={button}>Add</button>
                      </div>
                    </label>
                  </form>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
