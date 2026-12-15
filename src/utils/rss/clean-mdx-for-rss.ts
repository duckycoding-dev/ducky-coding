/**
 * Prepares MDX body content for plain Markdown rendering in RSS feeds by
 * stripping top-level ESM `import`/`export` statements (outside fenced code
 * blocks) and replacing self-closing MDX component tags (`<Image ... />`,
 * `<video ... />`) that MarkdownIt cannot resolve.
 */
export function cleanMdxForRss(mdxBody: string): string {
  const lines = mdxBody.split(/\r?\n/);
  const cleanedLines: string[] = [];
  let inCodeFence = false;

  for (const line of lines) {
    const trimmed = line.trim();

    if (/^(`{3,}|~{3,})/.test(trimmed)) {
      inCodeFence = !inCodeFence;
      cleanedLines.push(line);
      continue;
    }

    if (inCodeFence) {
      cleanedLines.push(line);
      continue;
    }

    // Strip top-level ESM import/export lines used by MDX
    if (/^(?:import|export)\s+/.test(trimmed)) {
      continue;
    }

    // Strip self-closing JSX component tags (e.g. <Image ... />) and JSX <video ... />
    if (/^<(?:[A-Z][A-Za-z0-9]*|video)\b[^>]*\/>$/.test(trimmed)) {
      continue;
    }

    cleanedLines.push(line);
  }

  return cleanedLines.join('\n').trim();
}
