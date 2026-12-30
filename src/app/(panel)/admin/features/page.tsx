import { redirect } from "next/navigation";
import { button, Card, Flash, ghost } from "@/components/ui";
import { api, can, requireMe } from "@/lib/api";
import { setFreeSongsSwitch, setGameLevelLockSwitch, setGamesSwitch, setLiveSwitch, setSongApprovalSwitch } from "../../../actions";

// Feature switches: features that ship hidden and are turned on here when the time comes. Needs the Feature switches
// switch (the owner has it).
export default async function Features({ searchParams }: PageProps<"/admin/features">) {
  const me = await requireMe();
  if (!can(me, "features.manage")) redirect("/dashboard");
  const sp = await searchParams;
  const { live, games, gameLevelLock, freeSongUpload, songAutoApprove } = await api<{ live: boolean; games: boolean; gameLevelLock: boolean; freeSongUpload: boolean; songAutoApprove: boolean }>("GET", "/admin/features");

  return (
    <>
      <div>
        <h1 className="text-2xl font-extrabold">Feature switches</h1>
        <p className="mt-1 text-sm text-muted">Turn features on or off for everyone. A change reaches open apps right away.</p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <Card title="Live streaming" hint="Video live streams only. Voice rooms are not affected.">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold">
              Status: <span className={live ? "text-success" : "text-muted"}>{live ? "On" : "Off"}</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {live
                ? "Everyone can go live. Turning it off ends every running stream at once."
                : "Nobody can go live or watch. Turn it on when the issues are solved."}
            </p>
            {new Date() < new Date("2027-01-01T00:00:00+05:30") ? (
              <p className="mt-1 text-sm text-muted">Closes by itself on 1 January 2027 at 12:00 AM India time, whatever is set here before then.</p>
            ) : null}
          </div>
          <form action={setLiveSwitch}>
            <input type="hidden" name="enabled" value={live ? "false" : "true"} />
            <button className={live ? ghost : button}>{live ? "Turn live off" : "Turn live on"}</button>
          </form>
        </div>
      </Card>

      <Card title="Games" hint="Greedy Jungle, Greedy Galaxy, Rocket, Lucky Slots and Roulette, all together.">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold">
              Status:{" "}
              <span className={games ? "text-success" : "text-muted"}>{games ? "On" : "Off"}</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {games
                ? "Everyone sees the Games button in rooms and can bet."
                : "The Games button, game tiles and Play links are hidden, and the server refuses bets. Bets already placed in a running round still pay out."}
            </p>
          </div>
          <form action={setGamesSwitch}>
            <input type="hidden" name="enabled" value={games ? "false" : "true"} />
            <button className={games ? ghost : button}>{games ? "Turn games off" : "Turn games on"}</button>
          </form>
        </div>
      </Card>

      <Card title="Lock games behind level" hint="Whether the coin games wait until a user reaches Level 3.">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold">
              Status: <span className={gameLevelLock ? "text-success" : "text-muted"}>{gameLevelLock ? "On" : "Off"}</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {gameLevelLock
                ? "Users below Level 3 see the games locked and can't bet."
                : "Everyone can play the games, even at Level 0."}
            </p>
          </div>
          <form action={setGameLevelLockSwitch}>
            <input type="hidden" name="enabled" value={gameLevelLock ? "false" : "true"} />
            <button className={gameLevelLock ? ghost : button}>{gameLevelLock ? "Unlock games for all levels" : "Lock games behind level"}</button>
          </form>
        </div>
      </Card>

      <Card title="Free song upload" hint="Who can add karaoke songs on this website's Add songs page.">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold">
              Status: <span className={freeSongUpload ? "text-success" : "text-muted"}>{freeSongUpload ? "On" : "Off"}</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {freeSongUpload
                ? "Every user can sign in here with their mobile number and add songs (with lyrics). Song approval below decides whether they go into the app at once."
                : "Only song uploaders (Users: Allow adding songs) and staff with Karaoke songs can add songs."}
            </p>
          </div>
          <form action={setFreeSongsSwitch}>
            <input type="hidden" name="enabled" value={freeSongUpload ? "false" : "true"} />
            <button className={freeSongUpload ? ghost : button}>{freeSongUpload ? "Turn free upload off" : "Turn free upload on"}</button>
          </form>
        </div>
      </Card>

      <Card title="Song approval" hint="Songs added by users (song uploaders, or everyone while Free song upload is on). Staff songs always go in at once.">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold">
              Status: <span className={songAutoApprove ? "text-success" : "text-muted"}>{songAutoApprove ? "Automatic" : "Needs your approval"}</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {songAutoApprove
                ? "New songs from users show in the app at once; hide any in Karaoke songs."
                : "New songs from users stay out of the app until you approve them in Karaoke songs › Waiting."}
            </p>
          </div>
          <form action={setSongApprovalSwitch}>
            <input type="hidden" name="enabled" value={songAutoApprove ? "false" : "true"} />
            <button className={songAutoApprove ? button : ghost}>{songAutoApprove ? "Require my approval" : "Approve automatically"}</button>
          </form>
        </div>
      </Card>
    </>
  );
}
