import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { generateClientSeed } from "../src/lib/provably-fair";

const prisma = new PrismaClient();

type SeedItem = {
  name: string;
  marketHashName: string;
  weapon: string | null;
  skin: string | null;
  exterior: string;
  image: string;
  rarity:
    | "CONSUMER"
    | "INDUSTRIAL"
    | "MILSPEC"
    | "RESTRICTED"
    | "CLASSIFIED"
    | "COVERT"
    | "CONTRABAND"
    | "EXTRAORDINARY";
};

// Static USD prices (cents) for our seeded items. These are deliberately
// set to representative market prices; replace with live prices via a
// scheduled price-sync job once a CSGO Market API key is configured.
const PRICE_BY_NAME: Record<string, number> = {
  "P250 | Sand Dune": 5,
  "MP9 | Sand Dashed": 4,
  "Glock-18 | Sand Dune": 5,
  "P90 | Storm": 6,
  "MP7 | Forest DDPAT": 5,
  "Five-SeveN | Forest Night": 7,
  "UMP-45 | Caramel": 6,
  "Sawed-Off | Forest DDPAT": 5,

  "AK-47 | Safari Mesh": 12,
  "AWP | Safari Mesh": 60,
  "M4A4 | Tornado": 9,
  "Glock-18 | Water Elemental": 200,
  "P90 | Asiimov": 600,
  "FAMAS | Pulse": 80,
  "MAC-10 | Heat": 350,
  "Galil AR | Eco": 60,
  "USP-S | Forest Leaves": 45,

  "AK-47 | Redline": 1900,
  "AWP | Asiimov": 9500,
  "M4A4 | Asiimov": 4500,
  "AK-47 | Vulcan": 12000,
  "AWP | Hyper Beast": 4000,
  "AWP | Lightning Strike": 18000,
  "M4A1-S | Hyper Beast": 1300,
  "USP-S | Kill Confirmed": 4200,
  "AK-47 | Bloodsport": 5800,
  "AWP | Neo-Noir": 4800,
  "Desert Eagle | Blaze": 35000,
  "AK-47 | Fire Serpent": 75000,

  "AWP | Dragon Lore": 1100000,
  "AWP | Medusa": 750000,
  "M4A4 | Howl": 600000,
  "AK-47 | Wild Lotus": 850000,
  "AK-47 | Case Hardened": 22000,

  "★ Karambit | Doppler": 220000,
  "★ Karambit | Fade": 320000,
  "★ Butterfly Knife | Fade": 280000,
  "★ Butterfly Knife | Tiger Tooth": 110000,
  "★ M9 Bayonet | Doppler": 150000,
  "★ Karambit | Marble Fade": 180000,
  "★ Bayonet | Tiger Tooth": 35000,
  "★ Bayonet | Lore": 45000,
  "★ Flip Knife | Slaughter": 28000,
  "★ Talon Knife | Doppler": 200000,
  "★ Skeleton Knife | Fade": 280000,

  "★ Specialist Gloves | Crimson Kimono": 480000,
  "★ Sport Gloves | Vice": 95000,
  "★ Sport Gloves | Hedge Maze": 60000,
  "★ Driver Gloves | King Snake": 75000,
  "★ Hand Wraps | Cobalt Skulls": 70000,
};

function priceFor(it: SeedItem): number {
  const baseName = it.name.replace(/ \([^)]+\)$/, "");
  const p = PRICE_BY_NAME[baseName];
  if (p !== undefined) return p;
  // sane fallback by rarity
  const fallback: Record<string, number> = {
    CONSUMER: 5,
    INDUSTRIAL: 12,
    MILSPEC: 60,
    RESTRICTED: 250,
    CLASSIFIED: 1500,
    COVERT: 5000,
    CONTRABAND: 800000,
    EXTRAORDINARY: 100000,
  };
  return fallback[it.rarity];
}

function rarityForCase(rarity: string): string {
  return rarity;
}

async function ensureItem(it: SeedItem) {
  const price = priceFor(it);
  const existing = await prisma.item.findUnique({ where: { marketHashName: it.marketHashName } });
  if (existing) return existing;
  return prisma.item.create({
    data: {
      marketHashName: it.marketHashName,
      name: it.name,
      weapon: it.weapon,
      skin: it.skin,
      exterior: it.exterior,
      imageUrl: it.image,
      rarity: it.rarity,
      priceUSDCents: price,
      priceRUBCents: Math.round(price * 95),
      pricedAt: new Date(),
    },
  });
}

async function ensureCase({
  slug,
  name,
  description,
  imageUrl,
  priceUSDCents,
  isFeatured = false,
  sortOrder = 0,
  contents,
}: {
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  priceUSDCents: number;
  isFeatured?: boolean;
  sortOrder?: number;
  contents: { itemId: string; weight: number }[];
}) {
  const c = await prisma.case.upsert({
    where: { slug },
    create: {
      slug,
      name,
      description,
      imageUrl,
      priceUSDCents,
      isFeatured,
      sortOrder,
      isActive: true,
    },
    update: {
      name,
      description,
      imageUrl,
      priceUSDCents,
      isFeatured,
      sortOrder,
      isActive: true,
    },
  });
  // Wipe and re-add contents
  await prisma.caseItem.deleteMany({ where: { caseId: c.id } });
  for (const ci of contents) {
    await prisma.caseItem.create({
      data: { caseId: c.id, itemId: ci.itemId, weight: ci.weight },
    });
  }
  return c;
}

async function main() {
  // 1. Items
  const dataPath = path.join(__dirname, "seed-data", "items.json");
  const raw = fs.readFileSync(dataPath, "utf8");
  const seedItems = JSON.parse(raw) as SeedItem[];
  console.log(`Seeding ${seedItems.length} items...`);
  const items: Record<string, { id: string; rarity: string; priceUSDCents: number; name: string }> = {};
  for (const it of seedItems) {
    const stored = await ensureItem(it);
    items[it.name] = {
      id: stored.id,
      rarity: stored.rarity,
      priceUSDCents: stored.priceUSDCents,
      name: stored.name,
    };
  }

  // Helper to look up by partial name
  const find = (frag: string) => {
    const exact = Object.values(items).find((i) => i.name === frag);
    if (exact) return exact;
    const partial = Object.values(items).find((i) => i.name.includes(frag));
    if (!partial) throw new Error(`Item not found in seed data: ${frag}`);
    return partial;
  };

  // 2. Cases. Use the highest-priced item's image as the case banner.
  const caseImage = async (highlightName: string) => {
    const it = find(highlightName);
    const stored = await prisma.item.findUnique({ where: { id: it.id } });
    return stored?.imageUrl ?? "";
  };

  const driftStarter = await ensureCase({
    slug: "drift-starter",
    name: "Drift Starter",
    description: "Cheap and cheerful — perfect for your first opens.",
    imageUrl: await caseImage("AK-47 | Redline"),
    priceUSDCents: 99,
    isFeatured: true,
    sortOrder: 0,
    contents: [
      { itemId: find("Sand Dune (Field-Tested)").id, weight: 30000 }, // P250
      { itemId: find("MP9 | Sand Dashed").id, weight: 25000 },
      { itemId: find("Glock-18 | Sand Dune").id, weight: 18000 },
      { itemId: find("P90 | Storm").id, weight: 15000 },
      { itemId: find("MP7 | Forest DDPAT").id, weight: 8000 },
      { itemId: find("Five-SeveN | Forest Night").id, weight: 3500 },
      { itemId: find("UMP-45 | Caramel").id, weight: 500 },
      { itemId: find("AK-47 | Safari Mesh").id, weight: 80 },
      { itemId: find("M4A4 | Tornado").id, weight: 50 },
      { itemId: find("AWP | Safari Mesh").id, weight: 10 },
      { itemId: find("AK-47 | Redline").id, weight: 1 },
    ],
  });

  const driftPremium = await ensureCase({
    slug: "drift-premium",
    name: "Drift Premium",
    description: "Mid-tier classics with a chance at AWP gold.",
    imageUrl: await caseImage("AWP | Asiimov"),
    priceUSDCents: 499,
    isFeatured: true,
    sortOrder: 1,
    contents: [
      { itemId: find("Galil AR | Eco").id, weight: 30000 },
      { itemId: find("FAMAS | Pulse").id, weight: 22000 },
      { itemId: find("USP-S | Forest Leaves").id, weight: 18000 },
      { itemId: find("AWP | Safari Mesh").id, weight: 10000 },
      { itemId: find("Glock-18 | Water Elemental").id, weight: 6000 },
      { itemId: find("MAC-10 | Heat").id, weight: 3000 },
      { itemId: find("M4A1-S | Hyper Beast").id, weight: 1500 },
      { itemId: find("AK-47 | Redline").id, weight: 800 },
      { itemId: find("AWP | Hyper Beast").id, weight: 200 },
      { itemId: find("AWP | Asiimov").id, weight: 30 },
      { itemId: find("★ Bayonet | Lore").id, weight: 5 },
    ],
  });

  const driftElite = await ensureCase({
    slug: "drift-elite",
    name: "Drift Elite",
    description: "Premium covert skins — for the connoisseurs.",
    imageUrl: await caseImage("AK-47 | Fire Serpent"),
    priceUSDCents: 1499,
    isFeatured: true,
    sortOrder: 2,
    contents: [
      { itemId: find("AK-47 | Redline").id, weight: 30000 },
      { itemId: find("USP-S | Kill Confirmed").id, weight: 16000 },
      { itemId: find("M4A4 | Asiimov").id, weight: 12000 },
      { itemId: find("AWP | Hyper Beast").id, weight: 9000 },
      { itemId: find("AWP | Neo-Noir").id, weight: 7000 },
      { itemId: find("AK-47 | Bloodsport").id, weight: 4500 },
      { itemId: find("AK-47 | Vulcan").id, weight: 1500 },
      { itemId: find("AWP | Asiimov").id, weight: 500 },
      { itemId: find("AWP | Lightning Strike").id, weight: 200 },
      { itemId: find("Desert Eagle | Blaze").id, weight: 60 },
      { itemId: find("★ Skeleton Knife").id, weight: 8 },
    ],
  });

  const knifeHunt = await ensureCase({
    slug: "knife-hunt",
    name: "Knife Hunt",
    description: "Heart pounding — every spin gets you closer to a blade.",
    imageUrl: await caseImage("Karambit | Doppler"),
    priceUSDCents: 4999,
    isFeatured: true,
    sortOrder: 3,
    contents: [
      { itemId: find("AK-47 | Redline").id, weight: 16000 },
      { itemId: find("AWP | Hyper Beast").id, weight: 12000 },
      { itemId: find("AWP | Asiimov").id, weight: 6000 },
      { itemId: find("AK-47 | Vulcan").id, weight: 4000 },
      { itemId: find("AK-47 | Bloodsport").id, weight: 3500 },
      { itemId: find("AK-47 | Case Hardened").id, weight: 2500 },
      { itemId: find("Desert Eagle | Blaze").id, weight: 1200 },
      { itemId: find("★ Flip Knife | Slaughter").id, weight: 500 },
      { itemId: find("★ Bayonet | Lore").id, weight: 350 },
      { itemId: find("★ Bayonet | Tiger Tooth").id, weight: 250 },
      { itemId: find("★ Butterfly Knife | Tiger Tooth").id, weight: 80 },
      { itemId: find("★ M9 Bayonet | Doppler").id, weight: 30 },
      { itemId: find("★ Karambit | Marble Fade").id, weight: 14 },
      { itemId: find("★ Karambit | Doppler").id, weight: 10 },
      { itemId: find("★ Talon Knife | Doppler").id, weight: 7 },
      { itemId: find("★ Karambit | Fade").id, weight: 4 },
      { itemId: find("★ Butterfly Knife | Fade").id, weight: 2 },
    ],
  });

  const dragonLore = await ensureCase({
    slug: "dragon-lore",
    name: "Dragon Lore",
    description: "High stakes for legendary skins. Are you brave enough?",
    imageUrl: await caseImage("AWP | Dragon Lore"),
    priceUSDCents: 9999,
    sortOrder: 4,
    contents: [
      { itemId: find("AK-47 | Bloodsport").id, weight: 18000 },
      { itemId: find("AWP | Asiimov").id, weight: 12000 },
      { itemId: find("AK-47 | Vulcan").id, weight: 9000 },
      { itemId: find("AWP | Lightning Strike").id, weight: 6000 },
      { itemId: find("AK-47 | Case Hardened").id, weight: 4500 },
      { itemId: find("Desert Eagle | Blaze").id, weight: 2800 },
      { itemId: find("AK-47 | Fire Serpent").id, weight: 1200 },
      { itemId: find("★ Karambit | Doppler").id, weight: 500 },
      { itemId: find("★ Karambit | Fade").id, weight: 200 },
      { itemId: find("M4A4 | Howl").id, weight: 60 },
      { itemId: find("AWP | Medusa").id, weight: 30 },
      { itemId: find("AK-47 | Wild Lotus").id, weight: 8 },
      { itemId: find("AWP | Dragon Lore").id, weight: 2 },
    ],
  });

  const glovesHeaven = await ensureCase({
    slug: "gloves-heaven",
    name: "Gloves Heaven",
    description: "Show-stopping gloves and elite knives.",
    imageUrl: await caseImage("★ Sport Gloves | Vice"),
    priceUSDCents: 7999,
    sortOrder: 5,
    contents: [
      { itemId: find("AWP | Asiimov").id, weight: 12000 },
      { itemId: find("USP-S | Kill Confirmed").id, weight: 9000 },
      { itemId: find("AK-47 | Bloodsport").id, weight: 6000 },
      { itemId: find("AWP | Lightning Strike").id, weight: 3500 },
      { itemId: find("★ Hand Wraps | Cobalt Skulls").id, weight: 1600 },
      { itemId: find("★ Driver Gloves | King Snake").id, weight: 1200 },
      { itemId: find("★ Sport Gloves | Hedge Maze").id, weight: 900 },
      { itemId: find("★ Sport Gloves | Vice").id, weight: 350 },
      { itemId: find("★ Karambit | Marble Fade").id, weight: 120 },
      { itemId: find("★ Karambit | Fade").id, weight: 40 },
      { itemId: find("★ Specialist Gloves | Crimson Kimono").id, weight: 8 },
    ],
  });

  console.log("Cases:", [driftStarter.slug, driftPremium.slug, driftElite.slug, knifeHunt.slug, dragonLore.slug, glovesHeaven.slug]);

  // 3. Admin user
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@local.test").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "admin12345";
  const adminHash = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      username: "admin",
      passwordHash: adminHash,
      role: "ADMIN",
      currency: "USD",
      balanceCents: 1_000_00, // $1000 of test funds
      clientSeed: generateClientSeed(),
    },
    update: {
      role: "ADMIN",
    },
  });

  // 4. Demo user
  const demoEmail = "demo@local.test";
  const demoHash = await bcrypt.hash("demo123", 10);
  await prisma.user.upsert({
    where: { email: demoEmail },
    create: {
      email: demoEmail,
      username: "demo",
      passwordHash: demoHash,
      role: "USER",
      currency: "USD",
      balanceCents: 500_00, // $500 to play with
      clientSeed: generateClientSeed(),
    },
    update: {},
  });

  console.log("Done. Admin login:", adminEmail, "/", adminPassword);
  console.log("Demo login:", demoEmail, "/ demo123");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
