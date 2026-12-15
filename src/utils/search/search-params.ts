export type SearchType = 'post' | 'meme' | 'all';

export interface SearchParams {
  q?: string;
  tags?: string[];
  topics?: string[];
  type: SearchType;
  page: number;
  pageSize: number;
}

export type ParseSearchParamsResult =
  { success: true; data: SearchParams } | { success: false; error: string };

const VALID_TYPES = new Set<string>(['post', 'meme', 'all']);
const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

function parseCommaList(
  raw: unknown,
  fieldName: string,
): { ok: true; value: string[] | undefined } | { ok: false; error: string } {
  if (raw === undefined) {
    return { ok: true, value: undefined };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: `${fieldName} must be a string` };
  }
  const items = raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (items.length === 0) {
    return { ok: false, error: `${fieldName} must contain at least one value` };
  }
  return { ok: true, value: items };
}

function parsePositiveInt(
  raw: unknown,
  fieldName: string,
  defaultValue: number,
  max?: number,
): { ok: true; value: number } | { ok: false; error: string } {
  if (raw === undefined) {
    return { ok: true, value: defaultValue };
  }
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (
    raw === '' ||
    typeof raw === 'boolean' ||
    !Number.isFinite(num) ||
    !Number.isInteger(num) ||
    num < 1
  ) {
    return { ok: false, error: `${fieldName} must be an integer >= 1` };
  }
  if (max !== undefined && num > max) {
    return { ok: false, error: `${fieldName} must be <= ${max}` };
  }
  return { ok: true, value: num };
}

/**
 * Pure, zero-dependency validator for `/search` query parameters.
 * Preserves the exact contract previously enforced by Zod in `search.types.ts`
 * without shipping a schema validation library to the browser.
 */
export function parseSearchParams(raw: unknown): ParseSearchParamsResult {
  if (raw === null || typeof raw !== 'object') {
    return { success: false, error: 'Search parameters must be an object' };
  }

  const input = raw as Record<string, unknown>;
  const errors: string[] = [];

  let q: string | undefined;
  if (input['q'] !== undefined) {
    if (typeof input['q'] !== 'string' || input['q'].length === 0) {
      errors.push('q must be a non-empty string');
    } else {
      q = input['q'];
    }
  }

  const tagsResult = parseCommaList(input['tags'], 'tags');
  if (!tagsResult.ok) errors.push(tagsResult.error);

  const topicsResult = parseCommaList(input['topics'], 'topics');
  if (!topicsResult.ok) errors.push(topicsResult.error);

  let type: SearchType = 'all';
  if (input['type'] !== undefined) {
    if (typeof input['type'] !== 'string' || !VALID_TYPES.has(input['type'])) {
      errors.push('type must be one of "post", "meme", or "all"');
    } else {
      type = input['type'] as SearchType;
    }
  }

  const pageResult = parsePositiveInt(input['page'], 'page', DEFAULT_PAGE);
  if (!pageResult.ok) errors.push(pageResult.error);

  const pageSizeResult = parsePositiveInt(
    input['pageSize'],
    'pageSize',
    DEFAULT_PAGE_SIZE,
    MAX_PAGE_SIZE,
  );
  if (!pageSizeResult.ok) errors.push(pageSizeResult.error);

  if (errors.length > 0) {
    return { success: false, error: errors.join('; ') };
  }

  const data: SearchParams = {
    type,
    page: pageResult.ok ? pageResult.value : DEFAULT_PAGE,
    pageSize: pageSizeResult.ok ? pageSizeResult.value : DEFAULT_PAGE_SIZE,
  };
  if (q !== undefined) data.q = q;
  if (tagsResult.ok && tagsResult.value !== undefined) {
    data.tags = tagsResult.value;
  }
  if (topicsResult.ok && topicsResult.value !== undefined) {
    data.topics = topicsResult.value;
  }

  return { success: true, data };
}

/**
 * Normalizes a `URLSearchParams` instance (supporting both comma-separated and
 * repeated `tags`/`topics` params from native GET forms) and validates it.
 */
export function parseUrlSearchParams(
  searchParams: URLSearchParams,
): ParseSearchParamsResult {
  const raw: Record<string, string> = {};

  for (const [key, value] of searchParams.entries()) {
    if (key === 'tags' || key === 'topics') continue;
    if (key === 'q' && value.trim() === '') continue;
    raw[key] = value;
  }

  const rawTags = searchParams.getAll('tags');
  if (rawTags.length > 0) {
    const activeTags = [
      ...new Set(
        rawTags
          .flatMap((v) => v.split(','))
          .map((v) => v.trim())
          .filter(Boolean),
      ),
    ];
    raw['tags'] = activeTags.join(',');
  }

  const rawTopics = searchParams.getAll('topics');
  if (rawTopics.length > 0) {
    const activeTopics = [
      ...new Set(
        rawTopics
          .flatMap((v) => v.split(','))
          .map((v) => v.trim())
          .filter(Boolean),
      ),
    ];
    raw['topics'] = activeTopics.join(',');
  }

  return parseSearchParams(raw);
}
