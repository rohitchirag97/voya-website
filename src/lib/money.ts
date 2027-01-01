// Money is shown in dollars. The API's amounts are "paise" (₹ × 100), where 1 is worth exactly 1 coin, and the API says
// how many make a dollar (server/src/lib/money.ts); 9350 only covers a server from before that.
export const usd = (paise: number, coinsPerDollar = 9350) => {
  const n = paise / coinsPerDollar;
  const small = n !== 0 && Math.abs(n) < 0.01;
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", ...(small && { maximumSignificantDigits: 3 }) });
};
export const inr = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
// The admin panel's money: $5.35 (₹500).
export const usdInr = (paise: number, coinsPerDollar?: number) => `${usd(paise, coinsPerDollar)} (${inr(paise)})`;
