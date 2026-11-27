import type { Metadata } from "next";
import { LegalPage, List, Mail, Section } from "@/components/Legal";

export const metadata: Metadata = { title: "Refund policy – VoyaLive", description: "Refunds for VoyaLive coin purchases made through Google Play or an authorised coin seller." };

export default function Refund() {
  return (
    <LegalPage
      title="Refund policy"
      intro={<p>Coins are a virtual item used inside VoyaLive. They have no cash value and can’t be withdrawn, sold or exchanged for money. This page explains when a coin purchase can be refunded.</p>}>
      <Section title="Coins bought through Google Play">
        <List
          items={[
            <>Within 48 hours of buying, you can ask Google for a refund from <a href="https://support.google.com/googleplay/answer/2479637" className="font-semibold text-primary hover:underline">Google Play’s refund page</a> or your Google Play order history.</>,
            <>After that, write to <Mail /> with your profile ID and the Google Play order number (it starts with GPA.). We refund within 7 days of purchase when the coins have not been spent.</>,
            "Paid but no coins arrived? Open the app again: it finishes any unfinished purchase by itself. If the coins still don’t show within a day, contact us with the order number. A purchase we never credit is refunded by Google Play automatically within 3 days.",
            "When a refund is approved, the coins from that purchase are taken back from your balance.",
          ]}
        />
      </Section>

      <Section title="Coins bought from a coin seller">
        <p>
          Authorised coin sellers carry the Coin Seller or Sub Seller badge, and the full list is in the app (Settings → Authorised Coin Sellers). If coins you paid an authorised seller for didn’t arrive, contact the seller first, then us with the payment proof and we will help sort it out. We can’t refund payments made to anyone who is not an authorised seller.
        </p>
      </Section>

      <Section title="What can’t be refunded">
        <List
          items={[
            "Coins already spent: gifts sent, SVIP, items, decorations, special IDs and game rounds.",
            "Diamonds, and coins received as gifts, rewards, event prizes or bonuses.",
            "Coins lost when an account is deleted, or banned for breaking our Terms.",
          ]}
        />
      </Section>

      <Section title="Charged by mistake or without permission">
        <p>
          If someone used your Google account to buy coins without your permission, contact Google Play first and tell us at <Mail /> so we can secure the account. Chargebacks or refunds obtained by fraud may lead to the account being suspended.
        </p>
      </Section>
    </LegalPage>
  );
}
