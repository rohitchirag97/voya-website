import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, List, Mail, Section } from "@/components/Legal";

export const metadata: Metadata = { title: "Terms of service – VoyaLive", description: "The rules for using VoyaLive: accounts, conduct, coins, gifts, hosts and termination." };

const a = "font-semibold text-primary hover:underline";

export default function Terms() {
  return (
    <LegalPage title="Terms of service" intro={<p>By creating an account or using VoyaLive you agree to these terms and to our <Link href="/privacy" className={a}>privacy policy</Link>. If you don’t agree, please don’t use the app.</p>}>
      <Section title="Your account">
        <List
          items={[
            "You must be 18 or older to use VoyaLive.",
            "Give true details when you sign up, keep one account per person unless we allow otherwise, and keep your sign-in code private. You are responsible for what happens on your account.",
            "Don’t pretend to be VoyaLive staff, a coin seller or another person. Staff accounts carry the Official mark.",
          ]}
        />
      </Section>

      <Section title="Community rules">
        <p>Rooms, live streams, posts and messages must not contain:</p>
        <List
          items={[
            "Nudity, sexual content, or anything that sexualises minors (see our child safety standards).",
            "Harassment, threats, hate speech, or bullying.",
            "Violence, self-harm encouragement, illegal drugs or weapons.",
            "Scams, spam, selling coins outside authorised sellers, or asking people for money, sign-in codes or personal details.",
            "Content you don’t have the right to share, including copyrighted music you aren’t allowed to play publicly.",
          ]}
        />
        <p>Room owners and admins can mute and remove people in their rooms. We may remove content and warn, suspend or ban accounts that break these rules.</p>
      </Section>

      <Section title="Coins, gifts and virtual items">
        <List
          items={[
            "Coins are a limited licence to use virtual features in VoyaLive. They are not money, have no cash value, and can’t be withdrawn, transferred outside the app or exchanged for cash.",
            "Buy coins only through Google Play or an authorised coin seller listed in the app. Coins bought elsewhere may be removed.",
            "Gifts, SVIP, items, decorations and special IDs are used up or expire as described in the app and can’t be returned.",
            <>Refunds follow our <Link href="/refund" className={a}>refund policy</Link>.</>,
            "In-app games use coins for entertainment only. Winnings are coins and can’t be cashed out.",
            "We may change prices, items and features, and fix balances that are wrong because of a bug, fraud or a refund.",
          ]}
        />
      </Section>

      <Section title="Hosts and agencies">
        <p>
          Hosts earn diamonds from gifts and may receive a monthly salary under the <Link href="/salary" className={a}>host salary policy</Link>. Salary is paid only to verified payout details, can be held while we check fraud or rule-breaking, and is not owed for diamonds gained by abuse, self-gifting rings or refunded purchases. Diamonds themselves have no cash value.
        </p>
      </Section>

      <Section title="Your content">
        <p>You own what you post. You give VoyaLive permission to host, show and stream it to other users as part of the service, for as long as it is on VoyaLive. We may remove content that breaks these terms or the law.</p>
      </Section>

      <Section title="Ending your account">
        <p>
          You can delete your account at any time (<Link href="/delete-account" className={a}>how</Link>). We may suspend or close accounts that break these terms; unused coins and items on a banned account are not refunded.
        </p>
      </Section>

      <Section title="The service">
        <p>
          VoyaLive is provided as it is. We work to keep it running, but rooms may drop, features may change, and we don’t guarantee it will always be available or error-free. To the extent the law allows, we aren’t liable for indirect losses, or for what other users say or do. Nothing here limits rights you have under Indian consumer law.
        </p>
      </Section>

      <Section title="Law and contact">
        <p>These terms are governed by the laws of India. If a dispute can’t be settled with our support team, it goes to the courts of India. We may update these terms; we change the date at the top and tell you in the app about important changes. Contact: <Mail />.</p>
      </Section>
    </LegalPage>
  );
}
