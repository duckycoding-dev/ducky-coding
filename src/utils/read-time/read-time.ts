export type ReadTimeLabelStyle = 'long' | 'short';

const DEFAULT_WORDS_PER_MINUTE = 200;

/**
 * Estimates reading time in whole minutes (minimum 1) from raw Markdown/MDX
 * content, stripping MDX import/export lines, JSX tags, and link URLs.
 */
export function estimateReadTime(
  markdownBody: string,
  wordsPerMinute = DEFAULT_WORDS_PER_MINUTE,
): number {
  const cleaned = markdownBody
    .replace(/^(?:import|export)\s.+$/gm, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/```[\s\S]*?```/g, (block) =>
      block.replace(/^```[^\n]*\n?/, '').replace(/```$/, ''),
    )
    .replace(/[`*_~>#]/g, ' ');

  const words = cleaned.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / wordsPerMinute));
}

export function formatReadTime(
  minutes: number,
  style: ReadTimeLabelStyle = 'short',
): string {
  return style === 'long' ? `${minutes}-minute read` : `${minutes} min read`;
}
