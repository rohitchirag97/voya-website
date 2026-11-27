import type { Metadata } from "next";
import { LegalPage, List, Mail, Section } from "@/components/Legal";

export const metadata: Metadata = { title: "Privacy policy – VoyaLive", description: "What VoyaLive collects, why, who it is shared with, and how to delete it." };

export default function Privacy() {
  return (
    <LegalPage title="Privacy policy" intro={<p>This policy explains what the VoyaLive app and website collect about you, why, who we share it with, and the choices you have. VoyaLive is operated from India. Questions: <Mail />.</p>}>
      <Section title="What we collect">
        <List
          items={[
            <><b>Sign-in details:</b> your phone number (we send a one-time code by SMS) and, if you use Google sign-in, your Google account ID and email.</>,
            <><b>Profile:</b> display name, profile picture, cover photos, bio, gender, birthday, hometown and interests. Your age and zodiac are shown from your birthday; the birthday itself is not.</>,
            <><b>What you post and send:</b> moments (posts), comments, room chat, private messages, gifts, reports and messages to our support team.</>,
            <><b>Voice and video:</b> when you take a seat or go live, your microphone (and camera, for live video) is streamed to the people in that room in real time. We do not record rooms.</>,
            <><b>Activity:</b> rooms you join, people you follow, profile visits, levels, mic time, game rounds and bets, coins, diamonds, items and SVIP.</>,
            <><b>Payments:</b> coin purchases through Google Play (we receive the order and purchase token, never your card or bank details) and purchases from authorised coin sellers.</>,
            <><b>Host payouts:</b> if you are a host or agency owner and ask for a salary payout, the bank or UPI details you enter.</>,
            <><b>Device and technical data:</b> IP address, app version, and the time you were last online, used to keep the service running and secure.</>,
          ]}
        />
        <p>Music you play into a room from your phone stays on your phone; only the sound is streamed. We do not collect your location, contacts or advertising ID, and the app has no advertising or third-party analytics.</p>
      </Section>

      <Section title="Why we use it">
        <List
          items={[
            "To create your account, sign you in and keep it secure.",
            "To run voice rooms, live streams, messages, gifts, games, events, levels and leaderboards.",
            "To process coin purchases, pay host salaries and keep accurate financial records.",
            "To keep the community safe: handling reports, preventing fraud and impersonation, and enforcing our Terms.",
            "To answer you when you contact support.",
          ]}
        />
      </Section>

      <Section title="What other people see">
        <p>Your display name, profile picture, cover photos, bio, age, gender, hometown, interests, profile ID, level, badges, followers and gifts are public to other users. What you say in a room is heard and seen by everyone in it. Your phone number and email are never shown to other users.</p>
      </Section>

      <Section title="Who we share it with">
        <p>We do not sell your data. We share it only with the services that run VoyaLive, and only what they need:</p>
        <List
          items={[
            <><b>ZEGOCLOUD</b> carries the live voice and video in rooms.</>,
            <><b>Google</b> for Google sign-in and Google Play payments.</>,
            <><b>Our SMS provider</b> receives your phone number to deliver sign-in codes.</>,
            <><b>Our hosting provider</b> stores the app’s data on our servers.</>,
          ]}
        />
        <p>We also disclose data when the law requires it, or to protect users from serious harm.</p>
      </Section>

      <Section title="How long we keep it">
        <p>We keep your data while your account exists. Private messages are deleted from our servers once they are delivered. When you delete your account, your profile, photos, sign-in details, posts, messages and follows are removed straight away. Records of purchases, gifts, coin and diamond balances and payouts are kept, no longer linked to your name or phone, for as long as tax, accounting and fraud-prevention rules require.</p>
      </Section>

      <Section title="Your choices">
        <List
          items={[
            "Edit or remove your profile details and photos at any time in the app.",
            "Block anyone, and choose which notifications you get, in Settings.",
            <>Delete your account in the app (Me → Settings → Delete account) or from our <a href="/delete-account" className="font-semibold text-primary hover:underline">account deletion page</a>.</>,
            <>Ask for a copy of your data, or a correction, by writing to <Mail />.</>,
          ]}
        />
      </Section>

      <Section title="Security">
        <p>Data travels over encrypted connections (HTTPS). Sign-in codes and session tokens are stored only as hashes, and access to our systems is limited to staff who need it. No system is perfectly secure, so please never share your sign-in code with anyone, including people claiming to be staff.</p>
      </Section>

      <Section title="Children">
        <p>VoyaLive is for adults aged 18 and over. We do not knowingly collect data from anyone younger, and we close accounts we learn belong to a minor. See our <a href="/child-safety" className="font-semibold text-primary hover:underline">child safety standards</a>.</p>
      </Section>

      <Section title="Changes">
        <p>If we change this policy we will update the date at the top, and tell you in the app when the change matters.</p>
      </Section>
    </LegalPage>
  );
}
