// Visual similarity search for item photos. Items don't have faces, so the
// face-api.js descriptor approach in face-matching.ts doesn't apply here.
// Instead this extracts a lightweight, dependency-free "embedding" — a
// downsampled color layout plus a coarse edge/shape signal — and compares
// vectors by cosine similarity. It's a classical computer-vision feature,
// not a learned deep-net embedding, so it's best at surfacing items with
// similar color and silhouette; always presented as a suggestion for a
// human to confirm, never an automatic match (same rule as item-matching.ts
// and face-matching.ts).
import sharp from "sharp";

const COLOR_GRID = 16; // 16x16 downsample capturing rough color layout
const EDGE_GRID = 8; // 8x8 downsample capturing rough edge/shape signal

export class ImageEmbeddingError extends Error {}

/** Extracts a normalized feature vector from an image buffer for similarity comparison. */
export async function extractItemImageEmbedding(buffer: Buffer): Promise<number[]> {
  let colorRaw: Buffer;
  let edgeRaw: Buffer;
  try {
    colorRaw = await sharp(buffer)
      .resize(COLOR_GRID, COLOR_GRID, { fit: "fill" })
      .removeAlpha()
      .raw()
      .toBuffer();

    const edgeSide = EDGE_GRID + 2; // +1px border on each side for gradient taps
    edgeRaw = await sharp(buffer)
      .resize(edgeSide, edgeSide, { fit: "fill" })
      .grayscale()
      .raw()
      .toBuffer();
  } catch {
    throw new ImageEmbeddingError("Could not process that image.");
  }

  const colorVec = Array.from(colorRaw, (v) => v / 255);

  const edgeSide = EDGE_GRID + 2;
  const edgeVec: number[] = [];
  for (let y = 1; y <= EDGE_GRID; y++) {
    for (let x = 1; x <= EDGE_GRID; x++) {
      const gx = edgeRaw[y * edgeSide + (x + 1)] - edgeRaw[y * edgeSide + (x - 1)];
      const gy = edgeRaw[(y + 1) * edgeSide + x] - edgeRaw[(y - 1) * edgeSide + x];
      edgeVec.push(Math.sqrt(gx * gx + gy * gy) / (255 * Math.SQRT2));
    }
  }

  const embedding = [...colorVec, ...edgeVec];
  const norm = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0)) || 1;
  return embedding.map((v) => v / norm);
}

/** Cosine similarity between two normalized embeddings, as a 0-100 percentage. */
export function embeddingSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return Math.round(Math.max(0, Math.min(1, dot)) * 1000) / 10;
}

export const ITEM_IMAGE_MATCH_THRESHOLD = 55; // similarity % below which we don't bother suggesting
