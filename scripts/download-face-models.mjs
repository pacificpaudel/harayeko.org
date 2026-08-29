// Downloads the face-api.js model weights used for AI-assisted photo
// matching (detection + landmarks + 128-d recognition descriptor).
// Run once via `npm run setup:models`. Models are gitignored — this keeps
// the repo lean and lets each environment fetch them independently.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODELS_DIR = path.join(__dirname, "..", "public", "models");
const BASE_URL =
  "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights";

const MODEL_SETS = [
  "tiny_face_detector_model",
  "face_landmark_68_model",
  "face_recognition_model",
];

async function downloadFile(url, destPath) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(destPath, buf);
}

async function main() {
  await mkdir(MODELS_DIR, { recursive: true });

  for (const modelName of MODEL_SETS) {
    const manifestUrl = `${BASE_URL}/${modelName}-weights_manifest.json`;
    console.log(`Fetching manifest: ${modelName}`);
    const manifestRes = await fetch(manifestUrl);
    if (!manifestRes.ok) {
      throw new Error(`Failed to fetch manifest for ${modelName}: ${manifestRes.status}`);
    }
    const manifestText = await manifestRes.text();
    await writeFile(path.join(MODELS_DIR, `${modelName}-weights_manifest.json`), manifestText);

    const manifest = JSON.parse(manifestText);
    const shardPaths = manifest.flatMap((entry) => entry.paths ?? []);

    for (const shard of shardPaths) {
      const shardUrl = `${BASE_URL}/${shard}`;
      const destPath = path.join(MODELS_DIR, shard);
      console.log(`  downloading ${shard}`);
      await downloadFile(shardUrl, destPath);
    }
  }

  console.log(`Done. Models saved to ${MODELS_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
