// Text-based match suggestions between a found-item report and open
// lost-item reports. There's no AI here (items don't have faces) — this is
// a deliberately simple heuristic scorer, always presented as a suggestion
// for the finder to manually confirm via the linkedLostItemId dropdown,
// never an automatic link.

export const ITEM_MATCH_SUGGESTION_THRESHOLD = 30; // score % below which we don't bother suggesting

type ItemMatchCandidate = {
  category: string;
  color: string | null;
  description: string | null;
};

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9ऀ-ॿ]+/)
      .filter((word) => word.length > 2)
  );
}

/** Returns a 0-100 heuristic similarity score between a lost item and a found report's description. */
export function itemMatchScore(lostItem: ItemMatchCandidate, foundReport: ItemMatchCandidate): number {
  let score = 0;

  if (lostItem.category && foundReport.category && lostItem.category === foundReport.category) {
    score += 50;
  }

  if (lostItem.color && foundReport.color && lostItem.color.toLowerCase() === foundReport.color.toLowerCase()) {
    score += 20;
  }

  if (lostItem.description && foundReport.description) {
    const a = tokenize(lostItem.description);
    const b = tokenize(foundReport.description);
    if (a.size > 0 && b.size > 0) {
      let overlap = 0;
      for (const word of a) {
        if (b.has(word)) overlap += 1;
      }
      const union = new Set([...a, ...b]).size;
      score += Math.round((overlap / union) * 30);
    }
  }

  return Math.min(100, score);
}
