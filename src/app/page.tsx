import { Bagel_Fat_One } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { supportEmail } from "@/components/Legal";

// Public landing page. Fully static: no session, no client JS. Art in public/home comes from the app and brand folders.
// Coin games stay off this page, same rule as the Play listing (app/PLAY_STORE.md).
const androidUrl = process.env.NEXT_PUBLIC_ANDROID_URL;
const display = Bagel_Fat_One({ weight: "400", subsets: ["latin"] });

const wrap = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const h2 = `${display.className} text-balance text-4xl leading-[1.05] sm:text-6xl`;

export default function Home() {
  return (
    <div className="flex flex-1 flex-col overflow-x-clip">
      <Hero />
      <main>
        <Rooms />
        <Games />
        <Live />
        <Emotes />
        <Safety />
      </main>
      <Footer />
    </div>
  );
}

function Hero() {
  return (
    <header className="relative overflow-hidden bg-primary text-ink">
      <nav className={`${wrap} relative z-10 flex items-center justify-between py-5`}>
        <span className={`${display.className} flex items-center gap-2.5 text-2xl`}>
          <Image src="/icon.png" alt="" width={40} height={40} className="rounded-xl bg-white" />
          VoyaLive
        </span>
        <div className="flex items-center text-sm font-bold">
          <a href="#games" className="hidden rounded-lg px-3 py-2 hover:bg-white/30 sm:block">Games</a>
          <a href="#safety" className="hidden rounded-lg px-3 py-2 hover:bg-white/30 sm:block">Safety</a>
          <Link href="/salary" className="rounded-lg px-3 py-2 hover:bg-white/30">Host salary</Link>
        </div>
      </nav>

      <div className={`${wrap} relative z-10 pt-8 text-center sm:pt-10`}>
        <h1 className={`${display.className} text-balance text-5xl leading-none sm:text-7xl lg:text-8xl`}>
          Pull up a seat. <span className="block text-white [-webkit-text-stroke:0.14em_var(--text)] [paint-order:stroke_fill]">The party talks back.</span>
        </h1>
        <p className="mx-auto mt-8 max-w-xl text-balance text-lg font-medium">
          Live voice rooms with real people. Take the mic, play a round of Ludo, or just listen in.
        </p>
        <Download />
      </div>

      {/* Everyone stands on the hero's bottom edge, in front of the speaking rings. */}
      <div aria-hidden className="relative mx-auto mt-12 h-88 max-w-6xl sm:h-104">
        <div className="absolute -bottom-72 left-1/2 h-144 w-xl -translate-x-1/2 lg:-bottom-182 lg:h-272 lg:w-272">
          <span className="animate-speak absolute inset-0 rounded-full bg-white/30" />
          <span className="animate-speak absolute inset-0 rounded-full bg-white/30 [animation-delay:-1.8s]" />
          <span className="absolute inset-0 rounded-full bg-white" />
        </div>
        <RoomPhone />
        <Image src="/home/mascot.png" alt="" width={900} height={829} loading="eager" sizes="(min-width: 1024px) 400px, 210px" className="absolute -bottom-3 left-1/2 w-40 -translate-x-[118%] sm:w-60 sm:-translate-x-[155%] lg:w-100 lg:-translate-x-[134%]" />
        <Image src="/home/duo_party.png" alt="" width={256} height={256} className="absolute -bottom-2 left-1/2 w-28 translate-x-[65%] sm:w-52 sm:translate-x-[70%] lg:w-64" />
      </div>
    </header>
  );
}

function Download() {
  const pill = "inline-flex h-14 items-center gap-3 rounded-full px-7 font-bold";
  return (
    <div className="mt-8 flex flex-wrap justify-center gap-3">
      {androidUrl ? (
        <a href={androidUrl} className={`${pill} bg-ink text-white hover:bg-night`}>
          <AndroidIcon /> Get it for Android
        </a>
      ) : (
        <span className={`${pill} bg-ink text-white`}>
          <AndroidIcon /> Android: coming soon
        </span>
      )}
      <span className={`${pill} border-2 border-ink`}>iPhone: coming soon</span>
    </div>
  );
}

// The app's room screen, drawn small: the owner's seat first, two people talking, two seats free.
function RoomPhone() {
  const seats = [
    { img: "voya", name: "Voya", talking: true },
    { img: "mochi", name: "Mochi" },
    { img: "tofu", name: "Tofu", talking: true },
    { img: "dance", name: "DJ Sunny" },
    { img: "laugh", name: "Haha" },
    { name: "No.6" },
    { img: "ludo", name: "Ludo King" },
    { name: "No.8" },
  ];
  return (
    <div className="absolute left-1/2 top-0 h-160 w-64 -translate-x-1/2 rounded-[2.75rem] bg-ink p-2 sm:w-80">
      <div className="h-full rounded-[2.25rem] bg-linear-to-br from-[#1c4fa0] via-night to-[#0a5560] px-4 pt-6 text-white">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold">Late night chai</p>
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold">128 here</span>
        </div>
        <div className="mt-6 grid grid-cols-4 gap-x-2 gap-y-4">
          {seats.map((s) => (
            <div key={s.name} className="text-center">
              <div className="relative mx-auto h-11 w-11 sm:h-14 sm:w-14">
                {s.talking && <span className="animate-speak absolute inset-0 rounded-full bg-primary/60" />}
                {s.img ? (
                  <Image src={`/home/${s.img}.png`} alt="" width={56} height={56} className={`relative h-full w-full rounded-full object-cover ${s.talking ? "ring-2 ring-primary" : ""}`} />
                ) : (
                  <span className="flex h-full w-full items-center justify-center rounded-full border-2 border-dashed border-white/40 text-xl text-white/60">+</span>
                )}
              </div>
              <p className="mt-1.5 truncate text-[10px] font-semibold sm:text-xs">{s.name}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 hidden w-fit rounded-2xl bg-white/12 px-3 py-2 text-xs sm:block"><b className="text-accent">Mochi</b> one more song please</p>
      </div>
    </div>
  );
}

function Rooms() {
  const items = [
    { img: "karaoke", title: "Sing", body: "Karaoke with the whole room as your crowd." },
    { img: "music", title: "Listen", body: "Play your music and let people drift in." },
    { img: "video", title: "Watch", body: "Put on a video and see it in sync, together." },
  ];
  return (
    <section className="bg-surface py-20 sm:py-28">
      <div className={`${wrap} grid items-center gap-12 lg:grid-cols-2`}>
        <div>
          <h2 className={h2}>A room for every mood.</h2>
          <p className="mt-5 max-w-md text-lg text-muted">
            Open your own with 8 to 20 seats, or walk into someone else’s. Listening is free, and so is raising your hand.
          </p>
        </div>
        <ul className="divide-y-2 divide-line">
          {items.map((f) => (
            <li key={f.title} className="flex items-center gap-6 py-5">
              <Image src={`/home/${f.img}.png`} alt="" width={76} height={76} />
              <div>
                <h3 className={`${display.className} text-2xl`}>{f.title}</h3>
                <p className="text-muted">{f.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Games() {
  const games = [["ludo", "Ludo"], ["pool", "8 Ball Pool"], ["carrom", "Carrom"], ["chess", "Chess"], ["draw", "Draw & Guess"], ["mafia", "Mafia"]];
  return (
    <section id="games" className="bg-accent py-20 text-ink sm:py-28">
      <div className={`${wrap} text-center`}>
        <h2 className={h2}>Your move. Keep talking.</h2>
        <p className="mx-auto mt-5 max-w-lg text-lg font-medium">Six games open right inside the room. Take a side, or heckle from the seats.</p>
        <ul className="mt-12 grid grid-cols-3 gap-x-4 gap-y-8 lg:grid-cols-6">
          {games.map(([img, name]) => (
            <li key={img} className="text-sm font-bold sm:text-base">
              <Image src={`/home/${img}.png`} alt="" width={216} height={216} className="mx-auto mb-3 w-full max-w-40 rounded-[22%]" />
              {name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Live() {
  return (
    <section className="bg-night py-20 text-white sm:py-28">
      <div className={`${wrap} grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]`}>
        <div aria-hidden className="overflow-hidden rounded-4xl">
          <div className="relative grid grid-cols-2">
            <Image src="/home/mochi.png" alt="" width={320} height={320} className="w-full" />
            <Image src="/home/tofu.png" alt="" width={320} height={320} className="w-full" />
            <span className={`${display.className} absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-ink text-2xl text-white sm:h-20 sm:w-20 sm:text-3xl`}>PK</span>
          </div>
          <div className="flex font-bold text-ink">
            <span className="w-[56%] bg-accent px-5 py-3">8,420</span>
            <span className="flex-1 bg-primary px-5 py-3 text-right">6,610</span>
          </div>
        </div>
        <div>
          <h2 className={h2}>Go live. Pick a rival.</h2>
          <p className="mt-5 text-lg text-white/75">
            Turn on your camera and challenge another host to a timed PK battle. Gifts from your fans decide who wins.
          </p>
          <Link href="/salary" className="mt-8 inline-flex h-14 items-center rounded-full bg-white px-7 font-bold text-ink hover:bg-white/90">
            See what hosts earn
          </Link>
        </div>
      </div>
    </section>
  );
}

function Emotes() {
  return (
    <section className="bg-[#ffe1dc] py-20 text-ink sm:py-28">
      <div className={`${wrap} text-center`}>
        <h2 className={h2}>Say it with Mochi & Tofu.</h2>
        <p className="mx-auto mt-5 max-w-lg text-lg font-medium">Send a hug, a present or a full sulk, right from your seat.</p>
        <div aria-hidden className="mt-10 flex flex-wrap items-end justify-center gap-4 sm:gap-8">
          {["hug", "gift", "smooch", "sulk", "comfort", "love"].map((e) => (
            <Image key={e} src={`/home/duo_${e}.png`} alt="" width={256} height={256} className="w-[28%] max-w-40 lg:w-[13%]" />
          ))}
        </div>
      </div>
    </section>
  );
}

function Safety() {
  return (
    <section id="safety" className="bg-surface">
      <div className={`${wrap} grid gap-12 py-20 sm:py-28 lg:grid-cols-2`}>
        <div>
          <h2 className={h2}>A friendly place, by design.</h2>
          <p className="mt-5 text-lg text-muted">
            Good rooms need good manners. Hosts can mute, remove and lock seats, anyone can report or block, and our team watches for anyone pretending to be staff.
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            <Point>Staff accounts carry the <b>Official</b> mark. Nobody else can use staff-style names.</Point>
            <Point>Report a person or a room in two taps. Blocked people can’t reach you.</Point>
            <Point>Room owners pick their own admins and can make a room private.</Point>
          </ul>
        </div>
        <div className="rounded-3xl bg-surface-high p-6 sm:p-8">
          <h3 className="text-lg font-bold">Buying coins? Look for the badge.</h3>
          <p className="mt-2 text-sm text-muted">
            Authorised sellers carry one of these badges on their profile. Only buy coins from them, and never share your login with anyone.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Badge src="/coin-seller.svg" name="Coin Seller" body="Appointed by VoyaLive." />
            <Badge src="/sub-seller.svg" name="Sub Seller" body="Appointed by a Coin Seller." />
          </div>
          <p className="mt-6 text-xs text-muted">The full list of authorised sellers is in the app: Settings → Authorised Coin Sellers.</p>
        </div>
      </div>
    </section>
  );
}

const Point = ({ children }: { children: ReactNode }) => (
  <li className="flex gap-3">
    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/15 text-xs text-success">✓</span>
    <span>{children}</span>
  </li>
);

const Badge = ({ src, name, body }: { src: string; name: string; body: string }) => (
  <div className="flex items-center gap-3 rounded-2xl bg-surface p-4">
    <Image src={src} alt={`${name} badge`} width={52} height={52} />
    <div>
      <p className="font-bold">{name}</p>
      <p className="text-xs text-muted">{body}</p>
    </div>
  </div>
);

function Footer() {
  return (
    <footer className="bg-primary pb-10 pt-20 text-center text-ink">
      <div className={wrap}>
        <h2 className={h2}>There’s a seat free.</h2>
        <Download />
        <div className="mt-16 flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm font-semibold">
          <a href={`mailto:${supportEmail}`} className="hover:underline">{supportEmail}</a>
          <Link href="/salary" className="hover:underline">Host salary levels</Link>
          <Link href="/privacy" className="hover:underline">Privacy</Link>
          <Link href="/terms" className="hover:underline">Terms</Link>
          <Link href="/refund" className="hover:underline">Refunds</Link>
          <Link href="/delete-account" className="hover:underline">Delete account</Link>
          <Link href="/child-safety" className="hover:underline">Child safety</Link>
          <span>© {new Date().getFullYear()} VoyaLive</span>
        </div>
      </div>
    </footer>
  );
}

const AndroidIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden>
    <path d="M17.6 9.48l1.84-3.18a.38.38 0 00-.66-.38l-1.87 3.23a11.4 11.4 0 00-9.82 0L5.22 5.92a.38.38 0 00-.66.38l1.84 3.18A10.8 10.8 0 001 18h22a10.8 10.8 0 00-5.4-8.52zM7 15.25a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5zm10 0a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5z" />
  </svg>
);
