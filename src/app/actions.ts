"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { api, ApiError, getMe } from "@/lib/api";
import { usdInr } from "@/lib/money";
import type { Part, Prize } from "@/lib/rewards";
import { ACCESS, REFRESH, setTokens, type Tokens } from "@/lib/session";

// Every action re-checks nothing itself: the API enforces who may do what. These only shape requests and messages.

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const amount = (f: FormData) => Number(str(f, "amount").replace(/[, ]/g, ""));
// Only same-site paths, so a crafted form can't bounce users elsewhere.
const backTo = (f: FormData, fallback: string) => {
  const b = str(f, "back");
  return b.startsWith("/") && !b.startsWith("//") ? b : fallback;
};
const withMsg = (path: string, key: "ok" | "error", msg: string) => {
  const u = new URL(path, "http://x");
  u.searchParams.delete("ok");
  u.searchParams.delete("error");
  u.searchParams.set(key, msg);
  return u.pathname + u.search;
};

// Runs an API call and returns to the page with a success or error message. redirect() must stay outside the try.
// `next`: where to go on success when it isn't `back` (decided by the call, e.g. a page for what it just created).
async function run(back: string, fn: () => Promise<string>, next?: () => string) {
  let to: string;
  try {
    const msg = await fn();
    to = withMsg(next?.() ?? back, "ok", msg);
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    if (e.status === 401) redirect("/login");
    to = withMsg(back, "error", friendly(e));
  }
  redirect(to);
}

// API messages written for people pass through; technical ones (validation dumps, bare codes) get a plain sentence.
const FRIENDLY: Record<string, string> = {
  VALIDATION_ERROR: "Please check what you entered. Numbers must be whole and at least 1.",
  AMOUNT_TOO_LARGE: "That’s more coins than a wallet can hold (about 214 crore). Use a smaller amount.",
  USER_NOT_FOUND: "We couldn’t find that user. Check the ID or name and try again.",
  CANNOT_BAN_STAFF: "Staff can’t be banned. Remove their staff role first.",
  CANNOT_BAN_SELF: "You can’t ban yourself.",
  FORBIDDEN: "Your account isn’t allowed to do that.",
  RATE_LIMITED: "Too many attempts in a short time. Wait a minute and try again.",
  INTERNAL: "Something went wrong on our side. Nothing was changed. Please try again.",
};
// A field check that failed: name the field (zod's "→ at durationMs") instead of a generic line.
const FIELD_NAMES: Record<string, string> = {
  durationMs: "Length in minutes must be between 10 seconds and 30 minutes (e.g. 3.5)",
  title: "Title is needed, up to 80 characters",
  artist: "Artist can be up to 80 characters",
  lyrics: "Lyrics are too long",
  genres: "Pick up to 5 genres from the list",
  voice: "Pick the voice from the list",
};
function friendly(e: ApiError) {
  if (e.code === "VALIDATION_ERROR") {
    if (!e.message.startsWith("✖") && e.message !== e.code) return e.message; // already written for people
    const field = /→ at (\w+)/.exec(e.message)?.[1];
    if (field && FIELD_NAMES[field]) return `Please check what you entered. ${FIELD_NAMES[field]}.`;
  }
  return FRIENDLY[e.code] ?? (e.message === e.code || /^[A-Z_]+$/.test(e.message) ? "That didn’t work. Please try again." : e.message);
}

const fmt = (n: number) => n.toLocaleString("en-IN");

// ---------- sign in / out ----------

async function signedIn(tokens: Tokens) {
  const secure = (await headers()).get("x-forwarded-proto") === "https";
  setTokens(await cookies(), tokens, secure);
}

export async function requestOtp(f: FormData) {
  const phone = str(f, "phone").replace(/[\s-]/g, "");
  let to: string;
  try {
    await api("POST", "/auth/otp/request", { phone });
    to = `/login?phone=${encodeURIComponent(phone)}`;
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    to = `/login?error=${encodeURIComponent(e.message)}`;
  }
  redirect(to);
}

export async function verifyOtp(f: FormData) {
  const phone = str(f, "phone");
  try {
    await signedIn(await api<Tokens>("POST", "/auth/otp/verify", { phone, code: str(f, "code") }));
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    redirect(`/login?phone=${encodeURIComponent(phone)}&error=${encodeURIComponent(e.message)}`);
  }
  redirect("/dashboard");
}

// Called by the Google button with the ID token Google gave the browser.
export async function googleSignIn(idToken: string) {
  try {
    await signedIn(await api<Tokens>("POST", "/auth/google", { idToken }));
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    return e.message;
  }
  redirect("/dashboard");
}

export async function logout() {
  await api("POST", "/auth/logout").catch(() => {});
  const jar = await cookies();
  jar.delete(ACCESS);
  jar.delete(REFRESH);
  redirect("/login");
}

// ---------- staff ----------

export async function setStaffRole(f: FormData) {
  const role = str(f, "role") || null;
  await run(backTo(f, "/admin"), async () => {
    await api("POST", `/admin/users/${str(f, "userId")}/staff-role`, { role });
    return role === "OWNER" ? "Ownership handed over. You are now an admin." : role ? "Role given" : "Role removed";
  });
}

// Empty specialId removes it. `style`: the badge design (blue, purple, black, red, green).
export async function setSpecialId(f: FormData) {
  const specialId = str(f, "specialId") || null;
  const style = str(f, "style") || undefined;
  await run(backTo(f, "/admin"), async () => {
    await api("POST", `/admin/users/${str(f, "userId")}/special-id`, { specialId, style });
    return specialId ? `Special ID ${specialId} given` : "Special ID removed";
  });
}

// V tags (verification marks): every ticked type; none ticked takes them all off.
export async function setVTags(f: FormData) {
  const vTags = f.getAll("vTags").map(String);
  await run(backTo(f, "/admin"), async () => {
    await api("POST", `/admin/users/${str(f, "userId")}/v-tags`, { vTags });
    return vTags.length ? "V tags saved" : "V tags removed";
  });
}

// Roles and V tags pages: add someone by their ID (or Special ID), without searching Users first.
type Found = { userId: string; displayName: string | null; vTags?: string[] };
async function findById(f: FormData) {
  const q = str(f, "user");
  const { users } = await api<{ users: (Found & { publicId: number; specialId: string | null })[] }>("GET", `/admin/users?q=${encodeURIComponent(q)}`);
  const u = users.find((x) => String(x.publicId) === q || x.specialId === q.toUpperCase());
  if (!u) throw new ApiError(404, "USER_NOT_FOUND", "Not found");
  return u;
}

export async function addRoleMember(f: FormData) {
  await run(backTo(f, "/admin/roles"), async () => {
    const u = await findById(f);
    await api("POST", `/admin/users/${u.userId}/staff-role`, { role: str(f, "role") });
    return `Role given to ${u.displayName ?? "them"}`;
  });
}

export async function addVTagHolder(f: FormData) {
  await run(backTo(f, V_TAGS_PAGE), async () => {
    const u = await findById(f);
    const tag = str(f, "tag");
    await api("POST", `/admin/users/${u.userId}/v-tags`, { vTags: [...new Set([...(u.vTags ?? []), tag])] });
    return `V tag given to ${u.displayName ?? "them"}`;
  });
}

// Takes one type off; the person's other V tags stay (sent along as "keep").
export async function removeVTagHolder(f: FormData) {
  await run(backTo(f, V_TAGS_PAGE), async () => {
    await api("POST", `/admin/users/${str(f, "userId")}/v-tags`, { vTags: f.getAll("keep").map(String) });
    return "V tag removed";
  });
}

// V tag types (admin panel > V tags).
const V_TAGS_PAGE = "/admin/v-tags";
const vTagBody = (f: FormData) => ({
  label: str(f, "label"),
  color: str(f, "color"),
  description: str(f, "description"),
});
// Dragged order, top first. Returns an error message, or null when saved (the list stays as dragged).
export async function saveVTagOrder(ids: string[]) {
  try {
    await api("PUT", "/admin/v-tags/order", { ids });
    return null;
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    if (e.status === 401) redirect("/login");
    return friendly(e);
  }
}
export async function createVTag(f: FormData) {
  await run(V_TAGS_PAGE, async () => {
    await api("POST", "/admin/v-tags", vTagBody(f));
    return `${str(f, "label")} added`;
  });
}
export async function updateVTag(f: FormData) {
  await run(V_TAGS_PAGE, async () => {
    await api("PATCH", `/admin/v-tags/${encodeURIComponent(str(f, "id"))}`, vTagBody(f));
    return "Saved";
  });
}
export async function deleteVTag(f: FormData) {
  await run(V_TAGS_PAGE, async () => {
    await api("DELETE", `/admin/v-tags/${encodeURIComponent(str(f, "id"))}`);
    return "V tag type deleted";
  });
}

// Countries (admin panel > Countries).
const COUNTRIES_PAGE = "/admin/countries";
export async function createCountry(f: FormData) {
  await run(COUNTRIES_PAGE, async () => {
    await api("POST", "/admin/countries", { name: str(f, "name"), code: str(f, "code"), idPrefix: Number(str(f, "idPrefix")) });
    return `${str(f, "name")} added`;
  });
}
export async function updateCountry(f: FormData) {
  await run(COUNTRIES_PAGE, async () => {
    await api("PATCH", `/admin/countries/${encodeURIComponent(str(f, "code"))}`, { ...(f.has("name") && { name: str(f, "name") }), ...(f.has("enabled") && { enabled: str(f, "enabled") === "true" }) });
    return "Saved";
  });
}
export async function setUserCountry(f: FormData) {
  await run(backTo(f, "/admin"), async () => {
    await api("POST", `/admin/users/${str(f, "userId")}/country`, { country: str(f, "country") });
    return "Country changed";
  });
}

// Staff only. Empty officialId gives them a regular 9-digit ID again.
export async function setOfficialId(f: FormData) {
  const raw = str(f, "officialId");
  await run(backTo(f, "/admin"), async () => {
    const r = await api<{ publicId: number }>("POST", `/admin/users/${str(f, "userId")}/official-id`, { officialId: raw ? Number(raw) : null });
    return raw ? `Official ID ${r.publicId} given` : `Back to a 9-digit ID: ${r.publicId}`;
  });
}

const BAN_LABEL: Record<string, string> = { "24h": "24 hours", "3d": "3 days", "7d": "7 days", "1m": "1 month", "1y": "1 year", life: "life" };

// Ban for a while or for good; they're signed out at once and see the reason and end time when they try to sign in.
export async function banUser(f: FormData) {
  const duration = str(f, "duration");
  await run(backTo(f, "/admin"), async () => {
    await api("POST", `/admin/users/${str(f, "userId")}/ban`, { duration, reason: str(f, "reason") });
    return duration === "life" ? "User banned for life" : `User banned for ${BAN_LABEL[duration] ?? duration}`;
  });
}

// Take back coins and/or one badge or item (e.g. sent by mistake); the reason goes to them in Notices.
export async function deductFromUser(f: FormData) {
  const [kind, id] = str(f, "item").split(":");
  const coins = str(f, "amount") ? amount(f) : 0;
  await run(backTo(f, "/admin"), async () => {
    const r = await api<{ taken: string }>("POST", `/admin/users/${str(f, "userId")}/deduct`, {
      coins,
      badgeId: kind === "badge" ? id : null,
      cosmeticId: kind === "item" ? id : null,
      reason: str(f, "reason"),
    });
    return `Taken back: ${r.taken}`;
  });
}

export async function unbanUser(f: FormData) {
  await run(backTo(f, "/admin"), async () => {
    await api("POST", `/admin/users/${str(f, "userId")}/unban`);
    return "User unbanned. They can sign in again.";
  });
}

export async function decideSeller(f: FormData) {
  const approve = str(f, "approve") === "true";
  await run(backTo(f, "/admin/sellers"), async () => {
    await api("POST", `/admin/coin-sellers/${str(f, "userId")}/decision`, { approve });
    return approve ? "Coin seller approved" : "Coin seller revoked";
  });
}

export async function mintCoins(f: FormData) {
  await run(backTo(f, "/admin/sellers"), async () => {
    const me = await getMe();
    const r = await api<{ balance: number; rupees: number }>("POST", `/admin/coin-sellers/${str(f, "userId")}/mint`, { amount: amount(f), idempotencyKey: str(f, "key") });
    return `Added ${fmt(amount(f))} coins (seller pays ${usdInr(r.rupees * 100, me?.coinsPerDollar)} upfront). Seller wallet: ${fmt(r.balance)}`;
  });
}

// ---------- agencies ----------

export async function createAgency(f: FormData) {
  await run("/admin/agencies", async () => {
    const a = await api<{ name?: string; code?: number; status: string }>("POST", "/admin/agencies", { owner: str(f, "owner"), name: str(f, "name"), kind: str(f, "kind") });
    if (a.status === "OFFERED") return `Offer sent. The agency "${str(f, "name")}" opens when they accept it in the app.`;
    return `Agency "${a.name}" created. Its Agency ID is ${a.code}.`;
  });
}

const AGENCY_DONE = { ACTIVE: "Agency is active", SUSPENDED: "Agency suspended", CLOSED: "Agency closed. All its hosts were let go." } as Record<string, string>;
export async function updateAgency(f: FormData) {
  const status = str(f, "status") || undefined;
  const name = str(f, "name") || undefined;
  const kind = str(f, "kind") || undefined;
  await run("/admin/agencies", async () => {
    await api("PATCH", `/admin/agencies/${str(f, "agencyId")}`, { status, name, kind });
    return status ? AGENCY_DONE[status]! : kind ? `Now a ${kind.toLowerCase()} agency: its hosts are paid on the ${kind.toLowerCase()} sheet` : "Agency renamed";
  });
}

export async function transferAgency(f: FormData) {
  await run("/admin/agencies", async () => {
    await api("POST", `/admin/agencies/${str(f, "agencyId")}/owner`, { owner: str(f, "owner") });
    return `Agency moved to ${str(f, "owner")}. They run it now.`;
  });
}

export async function setAgencyImage(f: FormData) {
  const file = f.get("file");
  await run("/admin/agencies", async () => {
    const body = new FormData();
    if (file instanceof File && file.size) body.append("file", file);
    await api("POST", `/admin/agencies/${str(f, "agencyId")}/image`, body);
    return "Agency image updated";
  });
}

// ---------- salaries and withdrawals ----------

export async function paySalaries(f: FormData) {
  const month = str(f, "month");
  await run(`/admin/salaries?month=${month}`, async () => {
    await api("POST", `/admin/salaries/${month}/pay`);
    return `Salaries for ${month} paid`;
  });
}

export async function decideWithdrawal(f: FormData) {
  const paid = str(f, "paid") === "true";
  await run(backTo(f, "/admin/withdrawals"), async () => {
    await api("POST", `/admin/withdrawals/${str(f, "id")}/decision`, { paid, note: str(f, "note") || null });
    return paid ? "Marked as paid" : "Rejected. The amount went back to their balance.";
  });
}

export async function decideSpecialId(f: FormData) {
  const approve = str(f, "approve") === "true";
  await run("/admin/special-ids", async () => {
    await api("POST", `/admin/special-id-requests/${str(f, "id")}/decision`, { approve, note: str(f, "note") || null });
    return approve ? "Approved. The Special ID is theirs now." : "Rejected. Their voucher is back so they can pick another.";
  });
}

// ---------- seller ----------

export async function sellCoins(f: FormData) {
  await run("/seller", async () => {
    const r = await api<{ balance: number; to: { displayName: string | null; publicId: number } }>("POST", "/coin-sellers/wallet/sell", {
      to: str(f, "to"),
      amount: amount(f),
      idempotencyKey: str(f, "key"),
    });
    return `Sent ${fmt(amount(f))} coins to ${r.to.displayName ?? r.to.publicId}. Seller wallet: ${fmt(r.balance)}`;
  });
}

export async function addSubSeller(f: FormData) {
  await run("/seller", async () => {
    await api("POST", "/coin-sellers/sub-sellers", { user: str(f, "user") });
    return "Offer sent. They become your sub seller when they accept it in the app.";
  });
}

export async function topUpSubSeller(f: FormData) {
  await run("/seller", async () => {
    const r = await api<{ balance: number }>("POST", `/coin-sellers/sub-sellers/${str(f, "userId")}/topup`, { amount: amount(f), idempotencyKey: str(f, "key") });
    return `Sent ${fmt(amount(f))} coins to the sub seller. Your seller wallet: ${fmt(r.balance)}`;
  });
}

export async function removeSubSeller(f: FormData) {
  await run("/seller", async () => {
    const r = await api<{ returned: number }>("DELETE", `/coin-sellers/sub-sellers/${str(f, "userId")}`);
    return `Sub seller removed. ${fmt(r.returned)} coins came back to your seller wallet.`;
  });
}

// ---------- gift catalog ----------

// Sends the gift form on as multipart: text fields as typed, files only when chosen.
const giftBody = (f: FormData) => {
  const body = new FormData();
  for (const k of ["name", "categoryId", "coinPrice", "maxQuantity", "sortOrder", "enabled"]) if (str(f, k)) body.append(k, k === "name" ? str(f, k) : str(f, k).replace(/[, ]/g, ""));
  if (f.has("lightupField")) body.append("lightup", f.get("lightup") ? "true" : "false"); // the box was on this form
  if (f.has("luckyField")) body.append("lucky", f.get("lucky") ? "true" : "false");
  if (f.has("mutedField")) body.append("muted", f.get("muted") ? "true" : "false");
  if (f.has("minLevel")) body.append("minLevel", str(f, "minLevel") || "0"); // empty: anyone can send it
  for (const k of ["icon", "effect"]) {
    const file = f.get(k);
    if (file instanceof File && file.size) body.append(k, file);
  }
  return body;
};
const giftCheck = (e: unknown) => {
  if (e instanceof ApiError && e.code === "VALIDATION_ERROR")
    throw new ApiError(400, "GIFT_INVALID", "Check the gift: a name up to 24 characters, a price from 1 to 1,00,00,000 coins, and up to 999 per send.");
  throw e;
};

export async function createGift(f: FormData) {
  await run(backTo(f, "/admin/gifts"), async () => {
    const g = await api<{ name: string }>("POST", "/admin/gifts", giftBody(f)).catch(giftCheck);
    return `"${g.name}" added. It's hidden: preview it, then press Show to put it in the gift box.`;
  });
}

export async function updateGift(f: FormData) {
  const enabled = str(f, "enabled");
  await run(backTo(f, "/admin/gifts"), async () => {
    const g = await api<{ name: string }>("PATCH", `/admin/gifts/${encodeURIComponent(str(f, "giftId"))}`, giftBody(f)).catch(giftCheck);
    return enabled === "true" ? `"${g.name}" is in the gift box` : enabled === "false" ? `"${g.name}" is hidden` : `"${g.name}" saved`;
  });
}

export async function createCategory(f: FormData) {
  await run(backTo(f, "/admin/gifts"), async () => {
    const c = await api<{ name: string }>("POST", "/admin/gift-categories", { name: str(f, "name"), sortOrder: Number(str(f, "sortOrder") || 100) });
    return `Category "${c.name}" added`;
  });
}

export async function updateCategory(f: FormData) {
  const enabled = str(f, "enabled");
  const body = enabled ? { enabled: enabled === "true" } : { name: str(f, "name"), sortOrder: Number(str(f, "sortOrder")) };
  await run(backTo(f, "/admin/gifts"), async () => {
    const c = await api<{ name: string }>("PATCH", `/admin/gift-categories/${str(f, "id")}`, body);
    return enabled === "true" ? `"${c.name}" shows in the gift box` : enabled === "false" ? `"${c.name}" is hidden, with its gifts` : `Category "${c.name}" saved`;
  });
}

// ---------- karaoke songs ----------

const songBody = (f: FormData) => {
  const body = new FormData();
  for (const k of ["title", "artist", "enabled", "lyrics"]) if (str(f, k)) body.append(k, str(f, k));
  // The song form's genre ticks and voice (sent even when empty, so unticking clears them); Show/Hide buttons send neither.
  if (str(f, "tags")) {
    body.append("genres", f.getAll("genres").map(String).join(","));
    body.append("voice", str(f, "voice"));
  }
  const mins = str(f, "minutes");
  if (mins) body.append("durationMs", String(Math.round(Number(mins.replace(",", ".")) * 60_000)));
  for (const k of ["track", "original", "cover", "lyricsFile"]) {
    const file = f.get(k);
    if (file instanceof File && file.size) body.append(k, file);
  }
  return body;
};

export async function createSong(f: FormData) {
  await run(backTo(f, "/admin/songs"), async () => {
    const s = await api<{ title: string }>("POST", "/admin/songs", songBody(f));
    return `"${s.title}" added. It's in the song list now.`;
  });
}

// The Add songs page (song uploaders, or everyone while Free song upload is on).
export async function uploadSong(f: FormData) {
  await run("/songs", async () => {
    if (!f.getAll("genres").length || !str(f, "voice")) throw new ApiError(400, "VALIDATION_ERROR", "Pick at least one genre and the voice, so people can find the song.");
    const s = await api<{ title: string; pending: boolean }>("POST", "/song-uploads", songBody(f));
    return s.pending ? `"${s.title}" added. It shows in the app once the VoyaLive team approves it.` : `"${s.title}" added. It's in the app's karaoke song list now.`;
  });
}

export async function setSongUploader(f: FormData) {
  const on = str(f, "on") === "true";
  await run(backTo(f, "/admin"), async () => {
    await api("POST", `/admin/users/${encodeURIComponent(str(f, "userId"))}/song-uploader`, { on });
    return on ? "They can add karaoke songs now: sign in on this website with their mobile number, then Add songs." : "They can't add songs any more.";
  });
}

export async function setSongApprovalSwitch(f: FormData) {
  const enabled = str(f, "enabled") === "true";
  await run("/admin/features", async () => {
    await api("POST", "/admin/features/song-approval", { enabled });
    return enabled ? "Songs users add now go into the app at once." : "Songs users add now wait for your approval in Karaoke songs.";
  });
}

export async function setFreeSongsSwitch(f: FormData) {
  const enabled = str(f, "enabled") === "true";
  await run("/admin/features", async () => {
    await api("POST", "/admin/features/free-songs", { enabled });
    return enabled ? "Free song upload is on. Every user can add songs now." : "Free song upload is off. Only song uploaders and staff can add songs.";
  });
}

export async function updateSong(f: FormData) {
  const enabled = str(f, "enabled");
  await run(backTo(f, "/admin/songs"), async () => {
    const s = await api<{ title: string }>("PATCH", `/admin/songs/${encodeURIComponent(str(f, "songId"))}`, songBody(f));
    return enabled === "true" ? `"${s.title}" is in the song list` : enabled === "false" ? `"${s.title}" is hidden` : `"${s.title}" saved`;
  });
}

// ---------- events ----------

// Boards and tasks as the panel's builder sends them (components/EventBuilder.tsx); the API checks every field.
type EventConfig = {
  page: { headerUrl: string | null; color: string; description: string; rules: string };
  boards: (Part & { rewards: Prize[] })[];
  tasks: Part[];
};
type AdminEvent = { id: string; title: string; config: EventConfig };

// Times are typed in India time (datetime-local has no zone).
const istDate = (f: FormData, k: string) => (str(f, k) ? new Date(`${str(f, k)}:00+05:30`).toISOString() : undefined);
const num = (f: FormData, k: string) => Number(str(f, k).replace(/[, ]/g, "") || 0);
const eventPath = (id: string) => `/admin/events/${encodeURIComponent(id)}`;
// Read-change-write the event's settings (boards and tasks live inside them).
async function changeConfig(id: string, change: (c: EventConfig) => EventConfig) {
  const e = await api<AdminEvent>("GET", eventPath(id));
  await api("PATCH", eventPath(id), { config: change(e.config) });
}

export async function createEvent(f: FormData) {
  let to = "/admin/events";
  await run("/admin/events", async () => {
    const e = await api<AdminEvent>("POST", "/admin/events", {
      title: str(f, "title"),
      startsAt: istDate(f, "startsAt"),
      endsAt: istDate(f, "endsAt"),
      published: false,
      bannerHome: true,
      bannerRoom: true,
      sortOrder: 0,
      giftCategoryId: null,
      config: { page: { headerUrl: null, color: "#08C9D9", description: "", rules: "" }, boards: [], tasks: [] },
    });
    to = eventPath(e.id);
    return `"${e.title}" created as a draft. Add its banner, page, leaderboards and tasks, then publish it.`;
  }, () => to);
}

export async function saveEventBasics(f: FormData) {
  const id = str(f, "id");
  await run(eventPath(id), async () => {
    const e = await api<AdminEvent>("GET", eventPath(id));
    await api("PATCH", eventPath(id), {
      title: str(f, "title"),
      startsAt: istDate(f, "startsAt"),
      endsAt: istDate(f, "endsAt"),
      published: f.get("published") === "on",
      bannerHome: f.get("bannerHome") === "on",
      bannerRoom: f.get("bannerRoom") === "on",
      homeTab: str(f, "homeTab") || "BOTH",
      repeat: str(f, "repeat") || "NONE",
      sortOrder: num(f, "sortOrder"),
      giftCategoryId: str(f, "giftCategoryId") ? num(f, "giftCategoryId") : null,
      config: { ...e.config, page: { ...e.config.page, color: str(f, "color") || "#08C9D9", description: str(f, "description"), rules: str(f, "rules") } },
    });
    return "Event saved";
  });
}

export async function uploadEventImage(f: FormData) {
  const id = str(f, "id");
  const slot = str(f, "slot") === "header" ? "header" : str(f, "slot") === "room" ? "room" : "banner";
  const file = f.get("file");
  await run(eventPath(id), async () => {
    const body = new FormData();
    if (file instanceof File && file.size) body.append("file", file);
    await api("POST", `${eventPath(id)}/${slot}`, body);
    return slot === "banner" ? "Banner updated" : slot === "room" ? "Room banner updated" : "Page header updated";
  });
}

// The builder's JSON for one board or task ("part").
const partOf = (f: FormData): Part => {
  try {
    return JSON.parse(String(f.get("part") ?? ""));
  } catch {
    throw new ApiError(400, "VALIDATION_ERROR", "That didn't save. Reload the page and try again.");
  }
};

export async function saveEventBoard(f: FormData) {
  const id = str(f, "id");
  const index = str(f, "index");
  await run(eventPath(id), async () => {
    const p = partOf(f);
    const rewards = p.metric === "ROOM_GIFTS" ? [] : (p.rewards ?? []).filter((r) => r.items.length);
    await changeConfig(id, (c) => {
      const board = { id: index === "" ? "" : c.boards[Number(index)]!.id, title: p.title, metric: p.metric, game: p.game, filters: p.filters, size: p.size ?? 10, rewards };
      return { ...c, boards: index === "" ? [...c.boards, board] : c.boards.map((b, i) => (i === Number(index) ? board : b)) };
    });
    return "Leaderboard saved";
  });
}

export async function saveEventTask(f: FormData) {
  const id = str(f, "id");
  const index = str(f, "index");
  await run(eventPath(id), async () => {
    const p = partOf(f);
    if (!p.reward?.items.length) throw new ApiError(400, "VALIDATION_ERROR", "Add at least one reward item to the task");
    await changeConfig(id, (c) => {
      const task = { id: index === "" ? "" : c.tasks[Number(index)]!.id, title: p.title, metric: p.metric, game: p.game, filters: p.filters, target: p.target ?? 0, daily: !!p.daily, reward: p.reward! };
      return { ...c, tasks: index === "" ? [...c.tasks, task] : c.tasks.map((t, i) => (i === Number(index) ? task : t)) };
    });
    return "Task saved";
  });
}

export async function removeEventPart(f: FormData) {
  const id = str(f, "id");
  const kind = str(f, "kind") === "task" ? "tasks" : "boards";
  const index = Number(str(f, "removeIndex") || str(f, "index"));
  await run(eventPath(id), async () => {
    await changeConfig(id, (c) => ({ ...c, [kind]: (c[kind] as unknown[]).filter((_, i) => i !== index) }));
    return kind === "tasks" ? "Task removed" : "Leaderboard removed";
  });
}

export async function approveEventPayouts(f: FormData) {
  const id = str(f, "id");
  await run(eventPath(id), async () => {
    const r = await api<{ paid: number; failures: string[] }>("POST", `${eventPath(id)}/payouts/approve`);
    return `${r.paid} ${r.paid === 1 ? "reward" : "rewards"} paid${r.failures.length ? `. These items couldn't be given (check they still exist in Items): ${r.failures.join(", ")}` : ""}`;
  });
}

// ---------- notices ----------

const NOTICES = "/admin/notices";
const noticeBody = (f: FormData) => ({
  title: str(f, "title"),
  body: String(f.get("body") ?? "").trim(),
  page: str(f, "page") || null,
  color: str(f, "color") || "#08C9D9",
  startsAt: istDate(f, "startsAt"),
  // Empty end (fine for inbox-only notices: it only stops the banner): 30 days after the start.
  endsAt: istDate(f, "endsAt") ?? new Date(Date.parse(istDate(f, "startsAt") ?? new Date().toISOString()) + 30 * 86_400_000).toISOString(),
  published: f.get("published") === "on",
  inInbox: f.get("inInbox") === "on",
  inCarousel: f.get("inCarousel") === "on",
  homeTab: str(f, "homeTab") || "BOTH",
  sortOrder: num(f, "sortOrder"),
});

export async function createNotice(f: FormData) {
  const file = f.get("file");
  await run(NOTICES, async () => {
    const n = await api<{ id: string; title: string }>("POST", NOTICES, noticeBody(f));
    if (file instanceof File && file.size) {
      const body = new FormData();
      body.append("file", file);
      await api("POST", `${NOTICES}/${n.id}/image`, body);
    }
    return `"${n.title}" saved${f.get("published") === "on" ? " and published" : " as a draft"}`;
  });
}

export async function updateNotice(f: FormData) {
  const id = encodeURIComponent(str(f, "id"));
  const file = f.get("file");
  await run(NOTICES, async () => {
    await api("PATCH", `${NOTICES}/${id}`, noticeBody(f));
    if ((file instanceof File && file.size) || f.get("removeImage") === "on") {
      const body = new FormData();
      if (f.get("removeImage") === "on") body.append("remove", "1");
      else body.append("file", file as File);
      await api("POST", `${NOTICES}/${id}/image`, body);
    }
    return "Notice saved";
  });
}

export async function deleteNotice(f: FormData) {
  await run(NOTICES, async () => {
    await api("DELETE", `${NOTICES}/${encodeURIComponent(str(f, "id"))}`);
    return "Notice deleted";
  });
}

// ---------- prize items ----------

const ITEMS = "/admin/items";
// The item form as the API wants it: text fields, colours (bubbles), and the picture / animation files if chosen.
const itemBody = (f: FormData, editing: boolean) => {
  const body = new FormData();
  for (const k of ["name", "description", "from", "to", "border", "text", "edge", "access", "accessAt"]) if (str(f, k)) body.append(k, str(f, k));
  if (editing) body.append("enabled", f.get("enabled") === "on" ? "true" : "false");
  body.append("forPrize", f.get("forPrize") === "on" ? "true" : "false");
  body.append("forMall", f.get("forMall") === "on" ? "true" : "false");
  body.append("internal", f.get("internal") === "on" ? "true" : "false");
  if (str(f, "kind") === "ROOM_BACKGROUND") body.append("isDefault", f.get("isDefault") === "on" ? "true" : "false");
  // Mall price and days: sent even when empty, which clears them (not for sale / forever). Badges have neither.
  if (f.has("mallPrice")) {
    body.append("mallPrice", str(f, "mallPrice"));
    body.append("mallDays", str(f, "mallDays"));
  }
  // The artwork box (SVGA, PNG or WebP; one or two files): the API sorts out which is which.
  for (const file of f.getAll("art")) if (file instanceof File && file.size) body.append("art", file);
  const locked = f.get("lockedArt"); // seat skins: the locked seat
  if (locked instanceof File && locked.size) body.append("lockedArt", locked);
  return body;
};
const KIND_NAME: Record<string, string> = { BADGE: "Badge", MEDAL: "Medal", AVATAR_FRAME: "Frame", CARD_DECOR: "Profile card", CHAT_BUBBLE: "Chat bubble", ENTRY_EFFECT: "Entry effect", SEAT_SKIN: "Seat skin", ROOM_BACKGROUND: "Room background" };

export async function createItem(f: FormData) {
  const kind = str(f, "kind");
  await run(ITEMS, async () => {
    await api("POST", `${ITEMS}/${encodeURIComponent(kind)}`, itemBody(f, false));
    return `${KIND_NAME[kind] ?? "Item"} "${str(f, "name")}" added.`;
  });
}

export async function updateItem(f: FormData) {
  const kind = str(f, "kind");
  await run(ITEMS, async () => {
    await api("PATCH", `${ITEMS}/${encodeURIComponent(kind)}/${encodeURIComponent(str(f, "itemId"))}`, itemBody(f, true));
    return `"${str(f, "name")}" saved`;
  });
}

// ---------- feature switches ----------

// Who may send an emote: empty boxes mean no requirement.
export async function setEmoteRule(f: FormData) {
  const n = (k: string) => Number(str(f, k) || 0);
  await run("/admin/emotes", async () => {
    const r = await api<{ minLevel: number; minSvip: number }>("PUT", `/admin/emotes/${encodeURIComponent(str(f, "emote"))}`, { minLevel: n("minLevel"), minSvip: n("minSvip") });
    const need = [r.minLevel && `Level ${r.minLevel}`, r.minSvip && `SVIP${r.minSvip}`].filter(Boolean).join(" and ");
    return `${str(f, "label")}: ${need ? `needs ${need}` : "open to everyone"}`;
  });
}

// Flying messages: price, free a day by level (rows lv0.., lvFree0..) and by SVIP tier (svip1..svip9).
export async function saveFlyingMessage(f: FormData) {
  const n = (k: string) => (str(f, k) === "" ? null : Number(str(f, k)));
  await run("/admin/flying-messages", async () => {
    const freeByLevel = Array.from({ length: 8 }, (_, i) => ({ minLevel: n(`lv${i}`), perDay: n(`lvFree${i}`) }))
      .filter((r): r is { minLevel: number; perDay: number } => r.minLevel !== null && r.perDay !== null);
    const freeBySvip = Array.from({ length: 9 }, (_, i) => ({ minSvip: i + 1, perDay: n(`svip${i + 1}`) }))
      .filter((r): r is { minSvip: number; perDay: number } => r.perDay !== null && r.perDay > 0);
    await api("PUT", "/admin/flying-message", { price: n("price") ?? 0, freeByLevel, freeBySvip });
    return "Flying messages saved";
  });
}

export async function setLiveSwitch(f: FormData) {
  const enabled = str(f, "enabled") === "true";
  await run("/admin/features", async () => {
    await api("POST", "/admin/features/live", { enabled });
    return enabled ? "Live streaming is on. Everyone can go live now." : "Live streaming is off. Running streams were ended.";
  });
}

export async function setGamesSwitch(f: FormData) {
  const enabled = str(f, "enabled") === "true";
  await run("/admin/features", async () => {
    await api("POST", "/admin/features/games", { enabled });
    return enabled ? "Games are on. Everyone can see and play them now." : "Games are off. They're hidden from everyone now.";
  });
}

export async function setGameLevelLockSwitch(f: FormData) {
  const enabled = str(f, "enabled") === "true";
  await run("/admin/features", async () => {
    await api("POST", "/admin/features/game-level-lock", { enabled });
    return enabled ? "Games are locked below Level 3 again." : "Games are open to every level now, even Level 0.";
  });
}

// ---------- give to user (owner) ----------

// Take a grant back; says how many coins came back (the rest had been spent).
export async function revokeGrant(f: FormData) {
  await run("/admin/grants", async () => {
    const r = await api<{ coinsTaken: number; coinsShort: number }>("POST", `/admin/grants/${encodeURIComponent(str(f, "grantId"))}/revoke`);
    const coins = r.coinsTaken ? ` ${r.coinsTaken.toLocaleString("en-IN")} coins taken back.` : "";
    const short = r.coinsShort ? ` ${r.coinsShort.toLocaleString("en-IN")} coins were already spent.` : "";
    return `Grant revoked.${coins}${short}`;
  });
}

export async function giveToUser(f: FormData) {
  await run("/admin/grants", async () => {
    let items: unknown;
    try {
      items = JSON.parse(String(f.get("items") ?? "[]"));
    } catch {
      items = [];
    }
    const r = await api<{ user: { name: string | null }; failures: string[] }>("POST", "/admin/grants", { user: str(f, "user"), reason: str(f, "reason"), items });
    return `Given to ${r.user.name ?? "them"}. They got a message in their inbox.${r.failures.length ? ` Some items couldn't be given: ${r.failures.join(", ")}.` : ""}`;
  });
}

// ---------- roles ----------

const roleBody = (f: FormData) => ({
  name: str(f, "name"),
  color: str(f, "color") || "#1D9BF0",
  permissions: f.getAll("perm").map(String),
  showTag: f.get("showTag") === "on",
  badgeId: str(f, "badgeId") || null,
  frameId: str(f, "frameId") || null,
});

export async function createRole(f: FormData) {
  await run("/admin/roles", async () => {
    await api("POST", "/admin/roles", roleBody(f));
    return `Role "${str(f, "name")}" created. Give it to someone in Users.`;
  });
}

export async function updateRole(f: FormData) {
  await run("/admin/roles", async () => {
    await api("PATCH", `/admin/roles/${encodeURIComponent(str(f, "id"))}`, roleBody(f));
    return `"${str(f, "name")}" saved`;
  });
}

export async function deleteRole(f: FormData) {
  await run("/admin/roles", async () => {
    const r = await api<{ members: number }>("DELETE", `/admin/roles/${encodeURIComponent(str(f, "id"))}`);
    return r.members ? `Role deleted. ${r.members} ${r.members === 1 ? "person is" : "people are"} back to regular users.` : "Role deleted";
  });
}

// ---------- Level badges ----------

const LEVEL_BADGES = "/admin/level-badges";

export async function uploadLevelBadges(f: FormData) {
  await run(LEVEL_BADGES, async () => {
    const body = new FormData();
    if (str(f, "level")) body.append("level", str(f, "level"));
    for (const file of f.getAll("art")) if (file instanceof File && file.size) body.append("art", file);
    const { saved } = await api<{ saved: number[] }>("POST", LEVEL_BADGES, body);
    return `Saved: Lv ${saved.join(", Lv ")}. Phones get it next time the app opens.`;
  });
}

// Room backgrounds only (other items can only be hidden): rooms using it go back to the default.
export async function deleteBackground(f: FormData) {
  await run(ITEMS, async () => {
    await api("DELETE", `${ITEMS}/ROOM_BACKGROUND/${encodeURIComponent(str(f, "itemId"))}`);
    return `"${str(f, "name")}" deleted`;
  });
}

export async function removeLevelBadge(f: FormData) {
  await run(LEVEL_BADGES, async () => {
    await api("DELETE", `${LEVEL_BADGES}/${encodeURIComponent(str(f, "level"))}`);
    return `Lv ${str(f, "level")} badge removed`;
  });
}

// ---------- SVIP designs ----------

const SVIP = "/admin/svip";
const FX_NAME: Record<string, string> = { entry: "entry banner", fullEntry: "full-screen entrance", seat: "seat medal", waves: "speaking waves", label: "name pill", name: "name shimmer", badge: "profile title badge" };

export async function uploadSvipFx(f: FormData) {
  const kind = str(f, "kind");
  const tier = str(f, "tier");
  await run(SVIP, async () => {
    const body = new FormData();
    const file = f.get("svga");
    if (file instanceof File && file.size) body.append("svga", file);
    await api("POST", `${SVIP}/fx/${encodeURIComponent(kind)}/${encodeURIComponent(tier)}`, body);
    return `SVIP${tier} ${FX_NAME[kind] ?? kind} updated. Phones get it next time the app opens.`;
  });
}

export async function removeSvipFx(f: FormData) {
  const kind = str(f, "kind");
  const tier = str(f, "tier");
  await run(SVIP, async () => {
    await api("DELETE", `${SVIP}/fx/${encodeURIComponent(kind)}/${encodeURIComponent(tier)}`);
    return `SVIP${tier} no longer has a ${FX_NAME[kind] ?? kind}`;
  });
}

// Love CP card backdrops: add or replace the animation at a starting level, move one, or remove it.
export async function uploadCpBackdrop(f: FormData) {
  const level = str(f, "level");
  await run(SVIP, async () => {
    const body = new FormData();
    const file = f.get("svga");
    if (file instanceof File && file.size) body.append("svga", file);
    await api("POST", `${SVIP}/cp-backdrop/${encodeURIComponent(level)}`, body);
    return `Love CP backdrop from Lv.${level} saved. Phones get it next time they open a profile.`;
  });
}
export async function moveCpBackdrop(f: FormData) {
  const from = str(f, "from");
  const to = str(f, "to");
  await run(SVIP, async () => {
    await api("POST", `${SVIP}/cp-backdrop/${encodeURIComponent(from)}/move`, { to: Number(to) });
    return `Backdrop now starts at Lv.${to}`;
  });
}
export async function removeCpBackdrop(f: FormData) {
  const level = str(f, "level");
  await run(SVIP, async () => {
    await api("DELETE", `${SVIP}/cp-backdrop/${encodeURIComponent(level)}`);
    return `Backdrop from Lv.${level} removed`;
  });
}

export async function createSvipItem(f: FormData) {
  await run(SVIP, async () => {
    await api("POST", `${SVIP}/items/${encodeURIComponent(str(f, "kind"))}/${encodeURIComponent(str(f, "tier"))}`, itemBody(f, false));
    return `"${str(f, "name")}" added for SVIP${str(f, "tier")} and above`;
  });
}

export async function updateSvipItem(f: FormData) {
  await run(SVIP, async () => {
    await api("PATCH", `${SVIP}/items/${encodeURIComponent(str(f, "kind"))}/${encodeURIComponent(str(f, "itemId"))}`, itemBody(f, true));
    return `"${str(f, "name")}" saved`;
  });
}

// ---------- splash screens ----------

const SPLASH = "/admin/splashes";

export async function saveSplash(f: FormData) {
  const id = str(f, "id");
  await run("/admin/splash", async () => {
    const [actionType, picked] = str(f, "action").split(":");
    const body = new FormData();
    body.append("title", str(f, "title"));
    body.append("startsAt", istDate(f, "startsAt") ?? "");
    body.append("endsAt", istDate(f, "endsAt") ?? "");
    body.append("sortOrder", String(num(f, "sortOrder")));
    body.append("actionType", actionType ?? "");
    // A listed event/notice, else the typed link or ID, else (editing, same kind) the one it already opens.
    const keep = str(f, "keep");
    const keepType = keep.slice(0, keep.indexOf(":"));
    const keepTarget = keep.slice(keep.indexOf(":") + 1);
    body.append("actionTarget", picked || str(f, "target") || (keep && keepType === actionType ? keepTarget : ""));
    if (id) body.append("enabled", f.get("enabled") === "on" ? "true" : "false");
    const file = f.get("art");
    if (file instanceof File && file.size) body.append("art", file);
    await api(id ? "PATCH" : "POST", id ? `${SPLASH}/${encodeURIComponent(id)}` : SPLASH, body);
    return id ? "Splash saved" : `"${str(f, "title")}" scheduled. Phones download it ahead and show it from its start.`;
  });
}

export async function deleteSplash(f: FormData) {
  await run("/admin/splash", async () => {
    await api("DELETE", `${SPLASH}/${encodeURIComponent(str(f, "id"))}`);
    return "Splash deleted";
  });
}

// ---------- business team ----------

export async function addTeamMember(f: FormData) {
  await run("/team", async () => {
    const r = await api<{ status: string }>("POST", "/team", { user: str(f, "user"), role: str(f, "role"), agencyName: str(f, "agencyName") || undefined, agencyKind: str(f, "agencyKind") || undefined });
    return r.status === "OFFERED" ? "Offer sent. They join when they accept it in the app" : r.status === "APPROVED" ? "Added" : "Added. Waiting for approval";
  });
}

// Staff: move a member (with their branch) under another leader (profile or special ID; empty: directly under VoyaLive).
export async function moveTeamMember(f: FormData) {
  await run(backTo(f, "/team"), async () => {
    await api("POST", `/team/${str(f, "userId")}/move`, { to: str(f, "to") || null });
    return `${str(f, "name")} moved ${str(f, "to") ? `under ID ${str(f, "to")}` : "directly under VoyaLive"}`;
  });
}

// Staff: take a member out of the team; the people under them move up to their leader.
export async function removeTeamMember(f: FormData) {
  await run("/team", async () => {
    await api("DELETE", `/team/${str(f, "userId")}`);
    return `${str(f, "name")} removed from the team`;
  });
}

export async function decideTeamMember(f: FormData) {
  const approve = str(f, "approve") === "1";
  await run("/team", async () => {
    await api("POST", `/team/${str(f, "userId")}/${approve ? "approve" : "reject"}`);
    return approve ? "Approved" : "Rejected";
  });
}

export async function setTeamLook(f: FormData) {
  await run("/team", async () => {
    await api("PUT", `/team/looks/${str(f, "role")}`, { badgeId: str(f, "badgeId") || null, frameId: str(f, "frameId") || null });
    return "Look saved. Everyone in the role has it now";
  });
}

// ---------- family levels ----------
const FAMILY_LEVELS = "/admin/family-levels";
export async function updateFamilyLevel(f: FormData) {
  await run(FAMILY_LEVELS, async () => {
    const body = new FormData();
    for (const k of ["minPoints", "maxMembers", "maxAdmins", "maxCoOwners"]) body.append(k, str(f, k).replace(/[^0-9]/g, ""));
    body.append("rewards", str(f, "items") || "[]");
    if (f.get("clearArt") === "on") body.append("clearArt", "true");
    const art = f.get("art");
    if (art instanceof File && art.size) body.append("art", art);
    await api("PATCH", `${FAMILY_LEVELS}/${encodeURIComponent(str(f, "level"))}`, body);
    return `Step saved. Phones see it next time they open a family.`;
  });
}

// ---------- new user check-in ----------
export async function updateCheckinDay(f: FormData) {
  await run("/admin/checkin", async () => {
    await api("PATCH", `/admin/checkin/${encodeURIComponent(str(f, "day"))}`, { rewards: JSON.parse(str(f, "items") || "[]") });
    return `Day ${str(f, "day")} saved.`;
  });
}

// Banned words (chat filter): add one or many (one per line or comma-separated), or remove one.
export async function addBannedWords(f: FormData) {
  await run("/admin/words", async () => {
    const r = await api<{ added: number }>("POST", "/admin/words", { words: str(f, "words"), whole: str(f, "whole") === "on" });
    return r.added === 1 ? "Word added. It's blocked within a minute." : `${r.added} words added. They're blocked within a minute.`;
  });
}
export async function removeBannedWord(f: FormData) {
  await run("/admin/words", async () => {
    await api("DELETE", `/admin/words/${encodeURIComponent(str(f, "id"))}`);
    return `"${str(f, "word")}" removed`;
  });
}

// Referrals: on/off and the coins each side gets.
export async function saveReferralSettings(f: FormData) {
  const coins = (k: string) => Math.max(0, Math.floor(Number(str(f, k).replace(/[^0-9]/g, "")) || 0));
  await run("/admin/referrals", async () => {
    await api("PUT", "/admin/referrals/settings", { enabled: str(f, "enabled") === "on", inviteeCoins: coins("inviteeCoins"), inviterCoins: coins("inviterCoins"), joinCoins: coins("joinCoins") });
    return "Referral settings saved.";
  });
}

// ---------- set levels ----------

export async function setUserLevel(f: FormData) {
  await run("/admin/levels", async () => {
    const r = await api<{ displayName: string | null; publicId: number; was: number; level: number }>("POST", "/admin/levels/user", { user: str(f, "user"), level: Number(str(f, "level")) });
    return `${r.displayName ?? "User"} (ID ${r.publicId}) is now Lv ${r.level} (was Lv ${r.was})`;
  });
}
export async function setRoomLevel(f: FormData) {
  await run("/admin/levels", async () => {
    const r = await api<{ title: string; number: number; was: number; level: number }>("POST", "/admin/levels/room", { number: Number(str(f, "number")), level: Number(str(f, "level")) });
    return `Room ${r.number} "${r.title}" is now Lv ${r.level} (was Lv ${r.was})`;
  });
}
