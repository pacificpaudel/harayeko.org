import path from "node:path";
import { Canvas, Image, ImageData, loadImage } from "canvas";
import * as faceapi from "face-api.js";
import sharp from "sharp";

// face-api.js was built for the browser; monkey-patch it with node-canvas
// so face detection/recognition can run server-side during report review.
// Its own isNodejs() check relies on CommonJS `require`, which doesn't
// exist in Next.js's ESM route bundles, so the Node environment must be
// set explicitly before monkeyPatch can attach node-canvas.
faceapi.env.setEnv(faceapi.env.createNodejsEnv());
// @ts-expect-error - patching globals to satisfy face-api.js's DOM checks
faceapi.env.monkeyPatch({ Canvas, Image, ImageData });

const MODELS_DIR = path.join(process.cwd(), "public", "models");

let modelsLoadedPromise: Promise<void> | null = null;

function loadModels(): Promise<void> {
  if (!modelsLoadedPromise) {
    modelsLoadedPromise = (async () => {
      await faceapi.nets.tinyFaceDetector.loadFromDisk(MODELS_DIR);
      await faceapi.nets.faceLandmark68Net.loadFromDisk(MODELS_DIR);
      await faceapi.nets.faceRecognitionNet.loadFromDisk(MODELS_DIR);
    })();
  }
  return modelsLoadedPromise;
}

export class NoFaceDetectedError extends Error {}

/**
 * Detects a single face in the given image buffer and returns its 128-d
 * descriptor for similarity comparison. This is used ONLY to surface
 * possible-match suggestions for human review — never to auto-confirm
 * identity (see AI matching safety rule in the product spec).
 */
export async function extractFaceDescriptor(buffer: Buffer): Promise<number[]> {
  await loadModels();
  // node-canvas (Cairo) can't decode WebP, a format the upload form accepts,
  // so re-encode every upload to PNG first regardless of its source format.
  const normalized = await sharp(buffer).png().toBuffer();
  const image = await loadImage(normalized);

  const detection = await faceapi
    // @ts-expect-error - node-canvas Image is compatible with face-api.js's expected input at runtime
    .detectSingleFace(image, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) {
    throw new NoFaceDetectedError("No face could be detected in the uploaded photo.");
  }

  return Array.from(detection.descriptor);
}

/**
 * Converts Euclidean distance between two 128-d descriptors into a rough
 * 0-100 "similarity" percentage for display. This is a heuristic signal,
 * not a biometric identity proof — always presented to users as a
 * suggestion requiring manual verification.
 */
export function descriptorSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let sumSquares = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sumSquares += diff * diff;
  }
  const distance = Math.sqrt(sumSquares);
  // face-api.js recognition distances typically range ~0 (same person) to
  // ~1.5+ (different people); 0.6 is the commonly used match threshold.
  // Map distance to an intuitive similarity percentage, clamped to [0, 100].
  const similarity = Math.max(0, Math.min(100, (1 - distance / 1.2) * 100));
  return Math.round(similarity * 10) / 10;
}

export const MATCH_SUGGESTION_THRESHOLD = 45; // similarity % below which we don't bother suggesting
