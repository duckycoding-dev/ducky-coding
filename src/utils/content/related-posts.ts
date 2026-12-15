export interface RelatedPostCandidate {
  slug: string;
  title: string;
  topicId: string;
  tags: readonly string[];
  publishedAtMs: number;
  manualRelatedSlugs?: readonly string[];
}

const SAME_TOPIC_WEIGHT = 3;
const SHARED_TAG_WEIGHT = 1;

/**
 * Selects recommended posts for a given post:
 * 1. Manually curated `relatedPosts` from frontmatter come first (in declared order).
 * 2. Remaining slots are filled automatically by score:
 *    - same topic: +3
 *    - each shared tag (case-insensitive): +1
 *    - tie-breakers: newest `publishedAtMs` descending, then title ascending.
 */
export function selectRelatedPosts<T extends RelatedPostCandidate>(
  current: T,
  candidates: readonly T[],
  limit = 2,
): T[] {
  if (limit <= 0) return [];

  const bySlug = new Map<string, T>();
  for (const candidate of candidates) {
    if (candidate.slug !== current.slug) {
      bySlug.set(candidate.slug, candidate);
    }
  }

  const picked: T[] = [];
  const pickedSlugs = new Set<string>();

  for (const manualSlug of current.manualRelatedSlugs ?? []) {
    if (picked.length >= limit) break;
    const match = bySlug.get(manualSlug);
    if (match && !pickedSlugs.has(match.slug)) {
      picked.push(match);
      pickedSlugs.add(match.slug);
    }
  }

  if (picked.length >= limit) return picked;

  const currentTagsLower = new Set(current.tags.map((t) => t.toLowerCase()));

  const scored = Array.from(bySlug.values())
    .filter((candidate) => !pickedSlugs.has(candidate.slug))
    .map((candidate) => {
      let score = 0;
      if (candidate.topicId === current.topicId) {
        score += SAME_TOPIC_WEIGHT;
      }
      for (const tag of candidate.tags) {
        if (currentTagsLower.has(tag.toLowerCase())) {
          score += SHARED_TAG_WEIGHT;
        }
      }
      return { candidate, score };
    })
    .sort((a, b) => {
      if (a.score !== b.score) return b.score - a.score;
      if (a.candidate.publishedAtMs !== b.candidate.publishedAtMs) {
        return b.candidate.publishedAtMs - a.candidate.publishedAtMs;
      }
      return a.candidate.title
        .toLowerCase()
        .localeCompare(b.candidate.title.toLowerCase());
    });

  for (const { candidate } of scored) {
    if (picked.length >= limit) break;
    picked.push(candidate);
  }

  return picked;
}
