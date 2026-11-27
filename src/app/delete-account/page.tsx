import type { Metadata } from "next";
import { LegalPage, List, Mail, Section } from "@/components/Legal";

export const metadata: Metadata = { title: "Delete your account – VoyaLive", description: "How to delete your VoyaLive account and what happens to your data." };

export default function DeleteAccount() {
  return (
    <LegalPage title="Delete your VoyaLive account" intro={<p>You can delete your account at any time, in the app or by email. Deleting can’t be undone.</p>}>
      <Section title="In the app (fastest)">
        <List items={["Open VoyaLive and sign in.", "Go to Me → Settings.", "Tap Delete account, then confirm twice."]} />
        <p>Your account is deleted at once and you are signed out.</p>
      </Section>

      <Section title="Without the app">
        <p>
          Email <Mail /> from any address with the subject <b>Delete my account</b>, and include the phone number you sign in with (or the Google account email) and your 9-digit profile ID if you know it. We may ask you to confirm with a code sent to that phone. We delete the account within 7 days and reply when it is done.
        </p>
      </Section>

      <Section title="What is deleted">
        <List
          items={[
            "Your phone number and Google sign-in, so they can be used to start a new account.",
            "Your display name, profile picture, cover photos, bio, birthday, gender, hometown and interests.",
            "Your posts, comments, likes, private messages, follows, followers, profile likes and visits.",
            "Your family membership, CP relationships, special ID, decorations and saved payout details.",
          ]}
        />
      </Section>

      <Section title="What is kept, and for how long">
        <p>
          Records of coin purchases, gifts sent and received, coin and diamond balances, game rounds and salary payouts are kept without your name or phone, for up to 8 years, because tax and accounting law requires it and to prevent fraud. Messages you wrote in room chats may still show to people who were in the room, without your name.
        </p>
      </Section>

      <Section title="Before you delete">
        <List
          items={[
            "Unused coins, diamonds, SVIP, items and unpaid salary are lost and can’t be refunded or moved.",
            "If you own a family, disband it first. Agency owners, coin sellers and staff must contact support to close those roles first.",
          ]}
        />
      </Section>
    </LegalPage>
  );
}
