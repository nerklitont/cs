import { ApiKeysForm } from "@/components/admin/api-keys-form";
import { getSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AdminApiKeysPage() {
  const csgoMarketKey = await getSetting("csgo_market_api_key");
  const steamApiKey = await getSetting("steam_web_api_key");
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl">API keys</h1>
      <p className="text-sm text-zinc-400 max-w-2xl">
        Configure integrations here. Keys are encrypted with AES-256-GCM before being stored in
        the database. Existing keys are not displayed in plain text — submit a new value to overwrite.
      </p>
      <ApiKeysForm
        hasCsgoKey={Boolean(csgoMarketKey)}
        hasSteamKey={Boolean(steamApiKey)}
      />
    </div>
  );
}
