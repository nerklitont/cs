import { getSetting } from "@/lib/settings";
import { SettingsForm } from "@/components/admin/settings-form";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const houseEdge = (await getSetting("house_edge_upgrade")) ?? "0.05";
  const announcement = (await getSetting("site_announcement")) ?? "";
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl">Settings</h1>
      <SettingsForm houseEdge={houseEdge} announcement={announcement} />
    </div>
  );
}
