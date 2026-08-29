// Seeds demo/placeholder data so the interface looks populated during
// development. All seeded people are clearly marked isDemo: true and use
// placeholder avatar images — never real individuals.
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client.ts";
import { PrismaPg } from "@prisma/adapter-pg";
import { extractFaceDescriptor } from "../src/lib/face-matching.ts";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function fetchFaceDescriptor(photoUrl: string): Promise<number[] | undefined> {
  try {
    const res = await fetch(photoUrl);
    const buffer = Buffer.from(await res.arrayBuffer());
    return await extractFaceDescriptor(buffer);
  } catch (err) {
    console.warn(`  could not compute face descriptor for ${photoUrl}:`, (err as Error).message);
    return undefined;
  }
}

const DEMO_PEOPLE = [
  {
    fullName: "John Doe (Demo)",
    age: 34,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=12",
    lastKnownLocation: "Helsinki, Finland",
    lastSeenDate: new Date("2026-08-20"),
    description: "Wearing a dark jacket and blue jeans. Approximately 180cm tall.",
    additionalInfo: "Has a small scar above the left eyebrow.",
    status: "MISSING" as const,
    notes: [
      { text: "Someone resembling this person was seen near the train station.", daysAgo: 6 },
    ],
  },
  {
    fullName: "Jane Smith (Demo)",
    age: 27,
    gender: "Female",
    photoUrl: "https://i.pravatar.cc/300?img=32",
    lastKnownLocation: "Espoo, Finland",
    lastSeenDate: new Date("2026-08-18"),
    description: "Red backpack, light grey coat.",
    status: "FOUND" as const,
    notes: [],
  },
  {
    fullName: "Robert Brown (Demo)",
    age: 61,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=51",
    lastKnownLocation: "Vantaa, Finland",
    lastSeenDate: new Date("2026-07-30"),
    description: "Last seen wearing a brown coat near the market square.",
    status: "DECEASED" as const,
    deceasedVerifiedBy: "Regional Police Verification Unit (demo)",
    notes: [],
  },
  {
    fullName: "Amara Okafor (Demo)",
    age: 19,
    gender: "Female",
    photoUrl: "https://i.pravatar.cc/300?img=45",
    lastKnownLocation: "Tampere, Finland",
    lastSeenDate: new Date("2026-08-24"),
    description: "Wearing a yellow rain jacket, carrying a university backpack.",
    additionalInfo: "Fluent in English and Finnish. Was heading to campus.",
    status: "MISSING" as const,
    notes: [],
  },
  {
    fullName: "Mikael Virtanen (Demo)",
    age: 8,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=14",
    lastKnownLocation: "Turku, Finland",
    lastSeenDate: new Date("2026-08-26"),
    description: "Small child, last seen wearing a red t-shirt with a dinosaur print.",
    status: "MISSING" as const,
    notes: [],
  },
];

async function main() {
  console.log("Seeding demo data…");

  for (const person of DEMO_PEOPLE) {
    const existing = await prisma.person.findFirst({ where: { fullName: person.fullName } });
    if (existing) {
      console.log(`  skip (exists): ${person.fullName}`);
      continue;
    }

    const faceDescriptor = await fetchFaceDescriptor(person.photoUrl);

    const created = await prisma.person.create({
      data: {
        fullName: person.fullName,
        age: person.age,
        gender: person.gender,
        photoUrl: person.photoUrl,
        faceDescriptor: faceDescriptor ?? undefined,
        lastKnownLocation: person.lastKnownLocation,
        lastSeenDate: person.lastSeenDate,
        description: person.description,
        additionalInfo: "additionalInfo" in person ? person.additionalInfo : undefined,
        status: person.status,
        moderationStatus: "APPROVED",
        isDemo: true,
        deceasedVerifiedBy: "deceasedVerifiedBy" in person ? person.deceasedVerifiedBy : undefined,
        deceasedVerifiedAt: person.status === "DECEASED" ? new Date("2026-08-02") : undefined,
        statusEvents: {
          create: [
            { status: "MISSING", note: "Report submitted for review.", actor: "system", createdAt: person.lastSeenDate },
            ...(person.status !== "MISSING"
              ? [
                  {
                    status: person.status,
                    note:
                      person.status === "DECEASED"
                        ? `Verified by ${"deceasedVerifiedBy" in person ? person.deceasedVerifiedBy : "admin"}`
                        : "Confirmed found.",
                    actor: "admin",
                  },
                ]
              : []),
          ],
        },
        notes: {
          create: person.notes.map((n) => ({
            text: n.text,
            moderationStatus: "APPROVED" as const,
            createdAt: new Date(Date.now() - n.daysAgo * 24 * 60 * 60 * 1000),
          })),
        },
      },
    });

    console.log(`  created: ${created.fullName}`);
  }

  console.log("Done.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
