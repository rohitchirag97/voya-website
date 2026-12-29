import { can, type Me } from "./api";

// Every panel menu, the access switch it needs (server lib/permissions.ts), and its sidebar group. A staff member sees
// only the menus their role allows; the dashboard sends them to the first one.
export const MENUS = [
  { group: "Overview", href: "/admin/analytics", label: "Analytics", icon: "chart", perm: "analytics.view" },
  { group: "People", href: "/admin", label: "Users", icon: "users", perm: "users.view" },
  { group: "People", href: "/admin/special-ids", label: "Special ID requests", icon: "crown", perm: "specialId.approve" },
  { group: "People", href: "/admin/roles", label: "Roles", icon: "shield", perm: "roles.assign" },
  { group: "People", href: "/admin/v-tags", label: "V tags", icon: "shield", perm: "vTags.manage" },
  { group: "People", href: "/admin/levels", label: "Set levels", icon: "crown", perm: "levels.set" },
  { group: "People", href: "/admin/words", label: "Banned words", icon: "shield", perm: "words.manage" },
  { group: "People", href: "/admin/agencies", label: "Agencies", icon: "agency", perm: "agencies.manage" },
  { group: "People", href: "/admin/sellers", label: "Coin sellers", icon: "coins", perm: "sellers.manage" },
  { group: "App content", href: "/admin/gifts", label: "Gifts", icon: "gift", perm: "gifts.manage" },
  { group: "App content", href: "/admin/emotes", label: "Emotes", icon: "gift", perm: "gifts.manage" },
  { group: "App content", href: "/admin/flying-messages", label: "Flying messages", icon: "gift", perm: "gifts.manage" },
  { group: "App content", href: "/admin/songs", label: "Karaoke songs", icon: "music", perm: "songs.manage" },
  { group: "App content", href: "/admin/events", label: "Events", icon: "trophy", perm: "events.manage" },
  { group: "App content", href: "/admin/notices", label: "Notices", icon: "megaphone", perm: "notices.manage" },
  { group: "App content", href: "/admin/items", label: "Items", icon: "gift", perm: "items.manage" },
  { group: "App content", href: "/admin/items#ROOM_BACKGROUND", label: "Room backgrounds", icon: "gift", perm: "items.manage" },
  { group: "App content", href: "/admin/svip", label: "SVIP designs", icon: "crown", perm: "svip.manage" },
  { group: "App content", href: "/admin/family-levels", label: "Family levels", icon: "crown", perm: "families.manage" },
  { group: "App content", href: "/admin/referrals", label: "Referrals", icon: "users", perm: "events.manage" },
  { group: "App content", href: "/admin/checkin", label: "New user check-in", icon: "gift", perm: "events.manage" },
  { group: "App content", href: "/admin/level-badges", label: "Level badges", icon: "crown", perm: "items.manage" },
  { group: "App content", href: "/admin/splash", label: "Splash screens", icon: "megaphone", perm: "splash.manage" },
  { group: "App content", href: "/admin/countries", label: "Countries", icon: "toggle", perm: "features.manage" },
  { group: "App content", href: "/admin/features", label: "Feature switches", icon: "toggle", perm: "features.manage" },
  { group: "Money", href: "/admin/game-profit", label: "Game profit", icon: "wallet", perm: "games.profit" },
  { group: "Money", href: "/admin/purchases", label: "Purchases", icon: "wallet", perm: "purchases.view" },
  { group: "Money", href: "/admin/coin-audit", label: "Coin audit", icon: "coins", perm: "coins.audit" },
  { group: "Users", href: "/admin/audit", label: "Audit log", icon: "shield", perm: "audit.view" },
  { group: "Money", href: "/admin/salaries", label: "Salaries", icon: "salary", perm: "salaries.pay" },
  { group: "Money", href: "/admin/withdrawals", label: "Withdrawals", icon: "withdraw", perm: "withdrawals.decide" },
  { group: "Money", href: "/admin/grants", label: "Give to user", icon: "coins", perm: "grants.give" },
] as const;

export const menusFor = (me: Me) => MENUS.filter((m) => can(me, m.perm));
