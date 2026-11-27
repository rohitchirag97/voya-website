import type { Metadata } from "next";
import { LegalPage, List, Mail, Section } from "@/components/Legal";

export const metadata: Metadata = { title: "Child safety standards – VoyaLive", description: "VoyaLive's standards against child sexual abuse and exploitation (CSAE), and how to report it." };

export default function ChildSafety() {
  return (
    <LegalPage
      title="Child safety standards"
      intro={<p>VoyaLive has zero tolerance for child sexual abuse and exploitation (CSAE) and child sexual abuse material (CSAM). These are our published standards.</p>}>
      <Section title="Adults only">
        <p>VoyaLive is for people aged 18 and over. Every account must give a birthday showing they are at least 18, and accounts we find belong to a minor are closed.</p>
      </Section>

      <Section title="What is not allowed">
        <List
          items={[
            "Any content that sexualises, exploits or endangers a child, in rooms, live video, posts, photos, chat or private messages.",
            "Grooming, or asking anyone to share sexual images of a minor.",
            "Sharing, requesting or linking to child sexual abuse material.",
          ]}
        />
        <p>Breaking these rules means an immediate, permanent ban.</p>
      </Section>

      <Section title="How to report">
        <List
          items={[
            "In the app: open the person’s profile or the room, tap Report, and choose the reason. Our team reviews every report.",
            <>By email: <Mail /> with the profile ID or room number and what happened.</>,
            <>If a child is in immediate danger, contact the police (112 in India) or the National Cyber Crime portal at <a href="https://cybercrime.gov.in" className="font-semibold text-primary hover:underline">cybercrime.gov.in</a>.</>,
          ]}
        />
      </Section>

      <Section title="What we do">
        <List
          items={[
            "Review reports and remove violating content and accounts as quickly as possible.",
            "Report child sexual abuse material and exploitation to the relevant authorities, including India’s National Cyber Crime Reporting Portal and the National Center for Missing & Exploited Children (NCMEC), as the law requires.",
            "Keep the evidence needed for investigations and cooperate with law enforcement.",
            "Give room owners and admins tools to mute, remove and block people, and every user the ability to block and report.",
          ]}
        />
      </Section>

      <Section title="Contact for child safety">
        <p>Our designated contact for child safety questions, including from Google Play and law enforcement: <Mail />.</p>
      </Section>
    </LegalPage>
  );
}
