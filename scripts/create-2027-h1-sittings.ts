import fs from "fs";
import path from "path";
import { PrismaClient } from "../lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

function loadDatabaseUrl(): string {
  for (const file of [".env.local", ".env"]) {
    const filePath = path.resolve(process.cwd(), file);
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, "utf-8");
    for (const line of content.split("\n")) {
      const match = line.match(/^DATABASE_URL\s*=\s*"?([^"]*)"?\s*$/);
      if (match && match[1]) return match[1];
    }
  }
  throw new Error("Fann ekki DATABASE_URL í .env.local eða .env");
}

const adapter = new PrismaPg({ connectionString: loadDatabaseUrl() });
const prisma = new PrismaClient({ adapter });

type NewSitting = {
  title: string;
  date: string; // staðbundinn tími, t.d. "2027-01-21T17:30" — Ísland er alltaf UTC+0, engin sumartími
  maxSeats: number;
  pricePerSeat: number;
};

const sittings: NewSitting[] = [
  { title: "21. janúar — kvöldverður", date: "2027-01-21T17:30", maxSeats: 36, pricePerSeat: 6900 },
  { title: "28. janúar — kvöldverður", date: "2027-01-28T17:30", maxSeats: 48, pricePerSeat: 6900 },
  { title: "11. febrúar — kvöldverður", date: "2027-02-11T17:30", maxSeats: 48, pricePerSeat: 6900 },
  { title: "18. febrúar — kvöldverður", date: "2027-02-18T17:30", maxSeats: 48, pricePerSeat: 6900 },
  { title: "4. mars — kvöldverður", date: "2027-03-04T17:30", maxSeats: 48, pricePerSeat: 6900 },
  { title: "11. mars — kvöldverður", date: "2027-03-11T17:30", maxSeats: 48, pricePerSeat: 6900 },
  { title: "1. apríl kl. 17:00 — á la carte kvöldverður", date: "2027-04-01T17:00", maxSeats: 12, pricePerSeat: 8900 },
  { title: "1. apríl kl. 17:15 — á la carte kvöldverður", date: "2027-04-01T17:15", maxSeats: 12, pricePerSeat: 8900 },
  { title: "1. apríl kl. 17:30 — á la carte kvöldverður", date: "2027-04-01T17:30", maxSeats: 12, pricePerSeat: 8900 },
  { title: "1. apríl kl. 17:45 — á la carte kvöldverður", date: "2027-04-01T17:45", maxSeats: 12, pricePerSeat: 8900 },
  { title: "1. apríl kl. 18:00 — á la carte kvöldverður", date: "2027-04-01T18:00", maxSeats: 12, pricePerSeat: 8900 },
];

async function main() {
  console.log(`Býr til ${sittings.length} æfingar...`);
  for (const s of sittings) {
    const created = await prisma.sitting.create({
      data: {
        title: s.title,
        date: new Date(s.date),
        mealType: "DINNER",
        maxSeats: s.maxSeats,
        pricePerSeat: s.pricePerSeat,
      },
    });
    console.log(`✓ ${created.title} — ${created.date.toISOString()} — ${created.maxSeats} sæti — ${created.pricePerSeat} kr.`);
  }
  console.log("Allt klárt.");
}

main()
  .catch((err) => {
    console.error("Villa:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
