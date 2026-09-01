// Seeds demo/placeholder data so the interface looks populated during
// development. All seeded people are clearly marked isDemo: true and use
// placeholder avatar images — never real individuals.
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "../src/generated/prisma/client";
import { extractFaceDescriptor } from "../src/lib/face-matching.ts";
import { extractItemImageEmbedding } from "../src/lib/item-image-matching.ts";
import { REPORT_FEE_NPR } from "../src/lib/item-fees.ts";

const prisma = new PrismaClient();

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

async function fetchItemImageEmbedding(photoUrl: string): Promise<number[] | undefined> {
  try {
    const res = await fetch(photoUrl);
    const buffer = Buffer.from(await res.arrayBuffer());
    return await extractItemImageEmbedding(buffer);
  } catch (err) {
    console.warn(`  could not compute image embedding for ${photoUrl}:`, (err as Error).message);
    return undefined;
  }
}

const DEMO_PEOPLE = [
  {
    fullName: "Ramesh Thapa",
    age: 34,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=12",
    lastKnownLocation: "Kathmandu, Nepal",
    lastSeenDate: new Date("2026-08-20"),
    description: "Wearing a dark jacket and blue jeans. Approximately 175cm tall.",
    additionalInfo: "Has a small scar above the left eyebrow.",
    status: "MISSING" as const,
    notes: [
      { text: "Someone resembling this person was seen near Ratna Park bus station.", daysAgo: 6 },
    ],
  },
  {
    fullName: "Sita Gurung",
    age: 27,
    gender: "Female",
    photoUrl: "https://i.pravatar.cc/300?img=32",
    lastKnownLocation: "Pokhara, Nepal",
    lastSeenDate: new Date("2026-08-18"),
    description: "Red backpack, light grey shawl.",
    status: "FOUND" as const,
    notes: [],
  },
  {
    fullName: "Krishna Bahadur Rai",
    age: 61,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=51",
    lastKnownLocation: "Biratnagar, Nepal",
    lastSeenDate: new Date("2026-07-30"),
    description: "Last seen wearing a brown daura suruwal near the local market.",
    status: "DECEASED" as const,
    deceasedVerifiedBy: "Nepal Police Verification Unit (demo)",
    notes: [],
  },
  {
    fullName: "Anita Shrestha",
    age: 19,
    gender: "Female",
    photoUrl: "https://i.pravatar.cc/300?img=45",
    lastKnownLocation: "Lalitpur, Nepal",
    lastSeenDate: new Date("2026-08-24"),
    description: "Wearing a yellow rain jacket, carrying a college backpack.",
    additionalInfo: "Fluent in Nepali and English. Was heading to campus.",
    status: "MISSING" as const,
    notes: [],
  },
  {
    fullName: "Bikash Tamang",
    age: 8,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=14",
    lastKnownLocation: "Bhaktapur, Nepal",
    lastSeenDate: new Date("2026-08-26"),
    description: "Small child, last seen wearing a red t-shirt with a dinosaur print.",
    status: "MISSING" as const,
    notes: [],
  },
  {
    fullName: "Kamala Adhikari",
    age: 74,
    gender: "Female",
    photoUrl: "https://i.pravatar.cc/300?img=47",
    lastKnownLocation: "Dharan, Nepal",
    lastSeenDate: new Date("2026-08-15"),
    description: "Elderly woman with early-stage memory loss, last seen wearing a floral shawl.",
    additionalInfo: "May not recognize her own name if approached. Carries a walking stick.",
    status: "MISSING" as const,
    notes: [
      { text: "A neighbor reported seeing her walking toward the riverside path.", daysAgo: 10 },
    ],
  },
  {
    fullName: "Suresh Magar",
    age: 42,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=53",
    lastKnownLocation: "Butwal, Nepal",
    lastSeenDate: new Date("2026-08-10"),
    description: "Construction worker, last seen in a high-visibility orange vest.",
    status: "FOUND" as const,
    notes: [
      { text: "Confirmed safe and reunited with family on Aug 22.", daysAgo: 7 },
    ],
  },
  {
    fullName: "Sunita Poudel",
    age: 16,
    gender: "Female",
    photoUrl: "https://i.pravatar.cc/300?img=25",
    lastKnownLocation: "Dhangadhi, Nepal",
    lastSeenDate: new Date("2026-08-27"),
    description: "Last seen wearing a school uniform and carrying a purple backpack.",
    additionalInfo: "Left home after an argument; family is concerned for her welfare.",
    status: "MISSING" as const,
    notes: [],
  },
  {
    fullName: "Hari Prasad Neupane",
    age: 55,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=60",
    lastKnownLocation: "Birgunj, Nepal",
    lastSeenDate: new Date("2026-07-15"),
    description: "Last seen near a riverside ghat, believed to have gone fishing alone.",
    status: "DECEASED" as const,
    deceasedVerifiedBy: "Nepal Police Verification Unit (demo)",
    notes: [
      { text: "Search and rescue team located remains near the riverbank.", daysAgo: 20 },
    ],
  },
  {
    fullName: "Puja Rana",
    age: 23,
    gender: "Female",
    photoUrl: "https://i.pravatar.cc/300?img=36",
    lastKnownLocation: "Nepalgunj, Nepal",
    lastSeenDate: new Date("2026-08-23"),
    description: "University exchange student, last seen wearing a green hoodie.",
    additionalInfo: "Speaks Nepali and English; may be disoriented, new to the area.",
    status: "MISSING" as const,
    notes: [],
  },
  {
    fullName: "Bijay Lama",
    age: 31,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=15",
    lastKnownLocation: "Dharan, Nepal",
    lastSeenDate: new Date("2026-08-05"),
    description: "Last seen leaving a hiking trailhead with a red backpack.",
    status: "FOUND" as const,
    notes: [],
  },
  {
    fullName: "Aasha Karki",
    age: 5,
    gender: "Female",
    photoUrl: "https://i.pravatar.cc/300?img=48",
    lastKnownLocation: "Itahari, Nepal",
    lastSeenDate: new Date("2026-08-28"),
    description: "Toddler, last seen wearing a pink raincoat and yellow boots at a playground.",
    status: "MISSING" as const,
    notes: [
      { text: "Playground CCTV is being reviewed by local authorities.", daysAgo: 1 },
    ],
  },
  {
    fullName: "Dilip Chaudhary",
    age: 68,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=59",
    lastKnownLocation: "Janakpur, Nepal",
    lastSeenDate: new Date("2026-08-12"),
    description: "Retired farmer, last seen wearing a heavy wool shawl.",
    additionalInfo: "Familiar with the surrounding fields; may have gone off-trail intentionally.",
    status: "MISSING" as const,
    notes: [],
  },
  {
    fullName: "Nirmala Basnet",
    age: 29,
    gender: "Female",
    photoUrl: "https://i.pravatar.cc/300?img=44",
    lastKnownLocation: "Hetauda, Nepal",
    lastSeenDate: new Date("2026-08-01"),
    description: "Nurse, last seen wearing scrubs after a night shift.",
    status: "FOUND" as const,
    notes: [
      { text: "Located safe at a relative's home; case closed by request.", daysAgo: 25 },
    ],
  },
  {
    fullName: "Santosh Khadka",
    age: 47,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=52",
    lastKnownLocation: "Bharatpur, Nepal",
    lastSeenDate: new Date("2026-08-21"),
    description: "Truck driver, vehicle found abandoned near a highway rest stop.",
    additionalInfo: "Phone last pinged near the Nepal-India border checkpoint.",
    status: "MISSING" as const,
    notes: [],
  },
  {
    fullName: "Radha Pandey",
    age: 38,
    gender: "Female",
    photoUrl: "https://i.pravatar.cc/300?img=39",
    lastKnownLocation: "Butwal, Nepal",
    lastSeenDate: new Date("2026-06-28"),
    description: "Last seen driving toward the East-West Highway after a family visit.",
    status: "DECEASED" as const,
    deceasedVerifiedBy: "Nepal Police Verification Unit (demo)",
    notes: [],
  },
  {
    fullName: "Prakash Bhattarai",
    age: 21,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=13",
    lastKnownLocation: "Dhulikhel, Nepal",
    lastSeenDate: new Date("2026-08-25"),
    description: "College student, last seen leaving a music festival alone.",
    status: "MISSING" as const,
    notes: [
      { text: "Festival staff say he left before the closing set on Friday.", daysAgo: 3 },
    ],
  },
  {
    fullName: "Devi Maya Sherpa",
    age: 82,
    gender: "Female",
    photoUrl: "https://i.pravatar.cc/300?img=49",
    lastKnownLocation: "Namche Bazaar, Nepal",
    lastSeenDate: new Date("2026-08-17"),
    description: "Elderly woman with mobility aid, last seen near a monastery garden.",
    status: "FOUND" as const,
    notes: [],
  },
  {
    fullName: "Anmol Yadav",
    age: 12,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=56",
    lastKnownLocation: "Janakpur, Nepal",
    lastSeenDate: new Date("2026-08-27"),
    description: "Last seen riding a blue bicycle away from a youth sports practice.",
    additionalInfo: "Was expected home by 6pm; did not arrive.",
    status: "MISSING" as const,
    notes: [],
  },
  {
    fullName: "Gita Oli",
    age: 24,
    gender: "Female",
    photoUrl: "https://i.pravatar.cc/300?img=41",
    lastKnownLocation: "Chitwan, Nepal",
    lastSeenDate: new Date("2026-08-19"),
    description: "Garment factory worker, last seen wearing a blue kurta near the bus park.",
    status: "FOUND" as const,
    notes: [
      { text: "Located safe at a friend's house in Bharatpur; case closed.", daysAgo: 8 },
    ],
  },
];

// Demo submissions stuck at PENDING moderation. These are intentionally
// excluded from the public site (src/app/page.tsx and the /api/persons
// listing both filter on moderationStatus: "APPROVED") — they exist only
// to populate the admin moderation queue (/api/admin/queue) for testing
// the approve/reject workflow against realistic-looking data.
const DEMO_PENDING_PEOPLE = [
  {
    fullName: "Rajan Basynat",
    age: 33,
    gender: "Male",
    photoUrl: "https://i.pravatar.cc/300?img=17",
    lastKnownLocation: "Dhulikhel, Nepal",
    lastSeenDate: new Date("2026-08-26"),
    description: "Newly submitted report awaiting moderator review. Last seen wearing a green jacket.",
    status: "MISSING" as const,
  },
  {
    fullName: "Manju Rai",
    age: 45,
    gender: "Female",
    photoUrl: "https://i.pravatar.cc/300?img=42",
    lastKnownLocation: "Ilam, Nepal",
    lastSeenDate: new Date("2026-08-24"),
    description: "Newly submitted report awaiting moderator review. Last seen near a tea garden.",
    status: "MISSING" as const,
  },
];

// Demo lost-item reports for the items side of the platform, each with a
// different reward amount. isDemo: true and clearly placeholder contact
// details — never real submissions.
const DEMO_LOST_ITEMS = [
  {
    itemName: "Black Leather Wallet",
    category: "Wallet/Purse",
    color: "Black",
    description: "Black leather bifold wallet with a citizenship card and a few bank cards inside.",
    photoUrl: "https://loremflickr.com/400/300/wallet?lock=101",
    lastSeenLocation: "Ratna Park, Kathmandu, Nepal",
    lastSeenDate: new Date("2026-08-24"),
    rewardAmountNpr: 200,
  },
  {
    itemName: "Samsung Galaxy Phone",
    category: "Mobile Phone",
    color: "Blue",
    description: "Blue Samsung Galaxy smartphone with a cracked screen protector, in a clear case.",
    photoUrl: "https://loremflickr.com/400/300/smartphone?lock=102",
    lastSeenLocation: "Lakeside, Pokhara, Nepal",
    lastSeenDate: new Date("2026-08-26"),
    rewardAmountNpr: 1500,
  },
  {
    itemName: "College Laptop Bag",
    category: "Bag",
    color: "Grey",
    description: "Grey canvas laptop bag with a college ID card and notebooks inside.",
    photoUrl: "https://loremflickr.com/400/300/backpack?lock=103",
    lastSeenLocation: "Patan Dhoka, Lalitpur, Nepal",
    lastSeenDate: new Date("2026-08-27"),
    rewardAmountNpr: 500,
  },
  {
    itemName: "Gold Wedding Ring",
    category: "Jewelry",
    color: "Gold",
    description: "Plain gold wedding band with a small engraving inside the band.",
    photoUrl: "https://loremflickr.com/400/300/jewelry?lock=104",
    lastSeenLocation: "New Road, Kathmandu, Nepal",
    lastSeenDate: new Date("2026-08-20"),
    rewardAmountNpr: 10000,
  },
  {
    itemName: "Mountain Bicycle",
    category: "Bicycle/Vehicle",
    color: "Red",
    description: "Red mountain bicycle with a black frame bag, last locked outside a tea shop.",
    photoUrl: "https://loremflickr.com/400/300/bicycle?lock=105",
    lastSeenLocation: "Boudha, Kathmandu, Nepal",
    lastSeenDate: new Date("2026-08-22"),
    rewardAmountNpr: 5000,
  },
];

async function seedLostItems() {
  for (const item of DEMO_LOST_ITEMS) {
    const existing = await prisma.lostItem.findFirst({ where: { itemName: item.itemName, isDemo: true } });
    if (existing) {
      if (!existing.photoUrl) {
        const imageEmbedding = await fetchItemImageEmbedding(item.photoUrl);
        await prisma.lostItem.update({
          where: { id: existing.id },
          data: { photoUrl: item.photoUrl, imageEmbedding },
        });
        console.log(`  backfilled photo: ${item.itemName}`);
      } else {
        console.log(`  skip (exists): ${item.itemName}`);
      }
      continue;
    }

    const imageEmbedding = await fetchItemImageEmbedding(item.photoUrl);

    const created = await prisma.lostItem.create({
      data: {
        itemName: item.itemName,
        category: item.category,
        color: item.color,
        description: item.description,
        photoUrl: item.photoUrl,
        imageEmbedding,
        lastSeenLocation: item.lastSeenLocation,
        lastSeenDate: item.lastSeenDate,
        rewardAmountNpr: item.rewardAmountNpr,
        contactInfo: "demo-contact@harayeko.org (demo record)",
        status: "LOST",
        moderationStatus: "APPROVED",
        isDemo: true,
        verificationToken: randomBytes(24).toString("base64url"),
        payments: {
          create: {
            kind: "REPORT_FEE",
            amountNpr: REPORT_FEE_NPR,
            platformFeeNpr: REPORT_FEE_NPR,
            status: "PAID",
            stripeCheckoutSessionId: `demo-seed-${randomBytes(8).toString("hex")}`,
          },
        },
      },
    });

    console.log(`  created: ${created.itemName} (reward Rs ${item.rewardAmountNpr})`);
  }
}

async function seedPending() {
  for (const person of DEMO_PENDING_PEOPLE) {
    const existing = await prisma.person.findFirst({ where: { fullName: person.fullName } });
    if (existing) {
      console.log(`  skip (exists): ${person.fullName}`);
      continue;
    }

    const created = await prisma.person.create({
      data: {
        fullName: person.fullName,
        age: person.age,
        gender: person.gender,
        photoUrl: person.photoUrl,
        lastKnownLocation: person.lastKnownLocation,
        lastSeenDate: person.lastSeenDate,
        description: person.description,
        status: person.status,
        moderationStatus: "PENDING",
        isDemo: true,
        statusEvents: {
          create: [{ status: "MISSING", note: "Report submitted for review.", actor: "system", createdAt: person.lastSeenDate }],
        },
      },
    });

    console.log(`  created (pending, hidden from site): ${created.fullName}`);
  }
}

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

  console.log("Seeding pending (hidden from public site) demo data…");
  await seedPending();

  console.log("Seeding demo lost items…");
  await seedLostItems();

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
