import { z } from "zod";

export const missingPersonSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  age: z.coerce.number().int().min(0).max(130).optional(),
  gender: z.string().trim().min(1, "Gender is required").max(40),
  lastKnownLocation: z.string().trim().max(200).optional(),
  lastSeenDate: z.string().optional(), // ISO date string
  description: z.string().trim().max(2000).optional(),
  additionalInfo: z.string().trim().max(2000).optional(),
  contactInfo: z.string().trim().min(1, "Contact information is required").max(500),
});

export const foundReportSchema = z.object({
  approxAge: z.coerce.number().int().min(0).max(130).optional(),
  gender: z.string().trim().min(1, "Gender is required").max(40),
  personCondition: z.enum(["ALIVE", "DECEASED"], {
    message: "Please specify whether the person is alive or deceased.",
  }),
  approxLocation: z.string().trim().max(200).optional(),
  foundAt: z.string().optional(),
  description: z.string().trim().max(2000).optional(),
  notes: z.string().trim().max(2000).optional(),
  linkedPersonId: z.string().trim().optional(),
  contactInfo: z.string().trim().min(1, "Contact information is required").max(500),
});

export const noteSchema = z.object({
  text: z.string().trim().min(2, "Note text is required").max(2000),
});

export const flagSchema = z.object({
  targetType: z.enum(["PERSON", "NOTE"]),
  personId: z.string().trim().optional(),
  noteId: z.string().trim().optional(),
  reason: z.string().trim().min(3, "Please describe the issue").max(1000),
});

export const lostItemSchema = z.object({
  itemName: z.string().trim().min(2, "Item name is required").max(120),
  category: z.string().trim().min(1, "Category is required").max(60),
  color: z.string().trim().max(60).optional(),
  description: z.string().trim().max(2000).optional(),
  lastSeenLocation: z.string().trim().max(200).optional(),
  lastSeenDate: z.string().optional(), // ISO date string
  rewardAmountNpr: z.coerce.number().int().min(0).max(10_000_000).optional(),
  contactInfo: z.string().trim().min(1, "Contact information is required").max(500),
});

export const foundItemSchema = z.object({
  itemName: z.string().trim().max(120).optional(),
  category: z.string().trim().max(60).optional(),
  color: z.string().trim().max(60).optional(),
  description: z.string().trim().max(2000).optional(),
  foundLocation: z.string().trim().max(200).optional(),
  foundAt: z.string().optional(),
  linkedLostItemId: z.string().trim().optional(),
  contactInfo: z.string().trim().min(1, "Contact information is required").max(500),
});

export const confirmReturnSchema = z.object({
  token: z.string().trim().min(1),
  claimId: z.string().trim().min(1),
});

export const statusChangeSchema = z.object({
  status: z.enum(["MISSING", "FOUND", "DECEASED"]),
  note: z.string().trim().max(1000).optional(),
  // Required (and only meaningful) when status === "DECEASED": name/role of
  // the person confirming this through the verification process.
  verifiedBy: z.string().trim().max(200).optional(),
});
