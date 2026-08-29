import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME || "missing-found-portal";
const R2_PUBLIC_BASE_URL = process.env.R2_PUBLIC_BASE_URL;

const r2Configured = Boolean(R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY);

let s3Client: S3Client | null = null;
function getClient() {
  if (!s3Client) {
    s3Client = new S3Client({
      region: "auto",
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: R2_ACCESS_KEY_ID!,
        secretAccessKey: R2_SECRET_ACCESS_KEY!,
      },
    });
  }
  return s3Client;
}

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 8 * 1024 * 1024; // 8MB

export class ImageValidationError extends Error {}

/**
 * Validates and stores an uploaded image, returning a publicly-accessible URL.
 * Uses Cloudflare R2 when credentials are configured, otherwise falls back
 * to local disk under public/uploads so the app runs without cloud setup.
 */
export async function storeImage(file: File): Promise<string> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new ImageValidationError("Only JPEG, PNG, or WEBP images are allowed.");
  }
  if (file.size > MAX_BYTES) {
    throw new ImageValidationError("Image must be smaller than 8MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const key = `uploads/${randomUUID()}.${ext}`;

  if (r2Configured) {
    await getClient().send(
      new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: key,
        Body: buffer,
        ContentType: file.type,
      })
    );
    if (R2_PUBLIC_BASE_URL) {
      return `${R2_PUBLIC_BASE_URL.replace(/\/$/, "")}/${key}`;
    }
    return `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET_NAME}/${key}`;
  }

  const localDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(localDir, { recursive: true });
  const filename = `${randomUUID()}.${ext}`;
  await writeFile(path.join(localDir, filename), buffer);
  return `/uploads/${filename}`;
}

export function isR2Configured() {
  return r2Configured;
}
