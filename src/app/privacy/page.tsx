export const metadata = { title: "Privacy Policy · Driftcase" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 prose prose-invert prose-sm">
      <h1>Privacy Policy</h1>
      <p>This is a placeholder Privacy Policy. Replace with your final, lawyer-reviewed policy before going live.</p>
      <h2>Data we store</h2>
      <ul>
        <li>Account credentials (hashed) and Steam ID/username when signing in via Steam.</li>
        <li>Trade URLs (when you provide them) for withdrawals.</li>
        <li>Game activity (case opens, upgrades, transactions).</li>
      </ul>
    </div>
  );
}
