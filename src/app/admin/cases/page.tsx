import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminCases() {
  const cases = await prisma.case.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { items: true, rolls: true } } },
  });
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl">Cases</h1>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-bg-surface2 text-zinc-400">
            <tr>
              <th className="text-left px-4 py-2">Name</th>
              <th className="text-left px-4 py-2">Slug</th>
              <th className="text-right px-4 py-2">Price</th>
              <th className="text-right px-4 py-2">Items</th>
              <th className="text-right px-4 py-2">Opens</th>
              <th className="text-right px-4 py-2">Active</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {cases.map((c) => (
              <tr key={c.id} className="border-t border-bg-line">
                <td className="px-4 py-2.5 text-white">{c.name}</td>
                <td className="px-4 py-2.5 text-zinc-400">{c.slug}</td>
                <td className="px-4 py-2.5 text-right text-gold-300">{formatPrice(c.priceUSDCents)}</td>
                <td className="px-4 py-2.5 text-right">{c._count.items}</td>
                <td className="px-4 py-2.5 text-right">{c._count.rolls}</td>
                <td className="px-4 py-2.5 text-right">{c.isActive ? "Yes" : "No"}</td>
                <td className="px-4 py-2.5 text-right">
                  <Link className="text-gold-300 hover:text-gold-200 text-xs" href={`/cases/${c.slug}`}>View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-zinc-500">
        Cases are seeded via <code>npm run db:seed</code>. A full case CRUD UI can be added later — items/weights are stored in the <code>CaseItem</code> table.
      </p>
    </div>
  );
}
