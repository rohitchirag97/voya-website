import { redirect } from "next/navigation";
import { Card } from "@/components/ui";
import { requireMe, sellerStatus, songAccess } from "@/lib/api";
import { menusFor } from "@/lib/nav";

// Sends each person to the part of the panel they can use.
export default async function Dashboard() {
  const me = await requireMe();
  const first = menusFor(me)[0];
  if (first) redirect(first.href);
  if ((await sellerStatus()) === "APPROVED") redirect("/seller");
  if (await songAccess()) redirect("/songs");
  return (
    <Card title="Nothing to manage here yet">
      <p className="text-sm text-muted">
        This panel is for VoyaLive staff, authorised coin sellers and song uploaders. Sellers and song uploaders are appointed by the VoyaLive team.
      </p>
    </Card>
  );
}
