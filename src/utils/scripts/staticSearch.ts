import { getVisiblePages } from '@components/pagination/get-visible-pages';
import { initModernDialogs } from '@utils/scripts/modernDialogs';
import {
  executeSearch,
  type SearchData,
  type SearchIndex,
  type SearchIndexMeme,
  type SearchIndexPost,
} from '@utils/search/search-engine';
import {
  parseUrlSearchParams,
  type SearchParams,
  type SearchType,
} from '@utils/search/search-params';
import {
  memeImageTransitionName,
  postImageTransitionName,
} from '@utils/view-transitions/view-transition-name';

const DEFAULT_PAGE_SIZE = 20;
const PAGE_SIZES = [10, 20, 50, 100] as const;

let cachedIndexPromise: Promise<SearchIndex> | undefined;

async function loadSearchIndex(): Promise<SearchIndex> {
  const response = await fetch('/search-index.json');
  if (!response.ok) {
    throw new Error(`Failed to load search index (${response.status})`);
  }
  return (await response.json()) as SearchIndex;
}

async function fetchSearchIndex(): Promise<SearchIndex> {
  if (!cachedIndexPromise) {
    cachedIndexPromise = loadSearchIndex();
  }
  try {
    return await cachedIndexPromise;
  } catch (err) {
    cachedIndexPromise = undefined;
    throw err;
  }
}

function buildSearchUrl(params: URLSearchParams): string {
  const query = params.toString();
  return query ? `/search?${query}` : '/search';
}

function buildPageUrl(baseParams: URLSearchParams, targetPage: number): string {
  const next = new URLSearchParams(baseParams);
  if (targetPage <= 1) {
    next.delete('page');
  } else {
    next.set('page', String(targetPage));
  }
  return buildSearchUrl(next);
}

function createTagElement(
  text: string,
  colorClass: string,
  title?: string,
): HTMLDivElement {
  const tag = document.createElement('div');
  tag.className = `text-secondary border-comic border-secondary font-bold ${colorClass} text-xs px-2 py-0.5 rounded-3xl`;
  if (title) tag.title = title;
  tag.textContent = text;
  return tag;
}

function renderPostCard(post: SearchIndexPost, index: number): HTMLLIElement {
  const li = document.createElement('li');

  const link = document.createElement('a');
  link.href = `/posts/${post.slug}`;
  link.className =
    'post-card-link block rounded-xl transition-all duration-300 focus:-translate-y-0.5 focus:shadow-comic-xl active:translate-y-0.5 active:shadow-comic';

  const article = document.createElement('article');
  article.className =
    'border-comic border-secondary overflow-hidden rounded-xl transition-all duration-300 bg-primary-100 shadow-comic-lg hover:-translate-y-1 hover:shadow-comic-xl active:shadow-comic active:translate-y-0.5 post-card grid';

  const media = document.createElement('div');
  media.className =
    'post-card-media bg-primary-700 border-secondary aspect-video overflow-hidden border-b-4';

  const img = document.createElement('img');
  img.src = post.bannerSrc;
  if (post.bannerSrcSet) img.srcset = post.bannerSrcSet;
  img.sizes =
    '(max-width: 511px) calc(100vw - 2rem), (max-width: 1300px) 32vw, 360px';
  img.width = post.bannerWidth;
  img.height = post.bannerHeight;
  img.alt = post.bannerAlt;
  img.loading = index < 4 ? 'eager' : 'lazy';
  img.decoding = index < 4 ? 'sync' : 'async';
  img.className = 'post-card-image h-full w-full object-cover';
  img.style.viewTransitionName = postImageTransitionName(post.slug);
  media.appendChild(img);

  const content = document.createElement('div');
  content.className =
    'post-card-content flex min-w-0 flex-col gap-3 px-4 pt-3 pb-4';

  const title = document.createElement('h3');
  title.className = 'post-card-title text-xl leading-tight font-black';
  title.textContent = post.title;
  content.appendChild(title);

  const summary = document.createElement('p');
  summary.className = 'post-card-summary hidden text-sm leading-snug';
  summary.textContent = post.summary;
  content.appendChild(summary);

  const footer = document.createElement('footer');
  footer.className = 'mt-auto flex flex-col items-end gap-2';

  if (post.authorLabel) {
    const authorP = document.createElement('p');
    authorP.className = 'text-right text-xs font-semibold';
    authorP.textContent = post.authorLabel;
    footer.appendChild(authorP);
  }

  const metaP = document.createElement('p');
  metaP.className =
    'flex flex-wrap justify-end gap-x-1.5 text-right text-xs font-semibold italic';
  const timeEl = document.createElement('time');
  timeEl.dateTime = post.publicationDateIso;
  timeEl.textContent = post.publicationDateLabel;
  const dot = document.createElement('span');
  dot.setAttribute('aria-hidden', 'true');
  dot.textContent = '·';
  const readTimeSpan = document.createElement('span');
  readTimeSpan.textContent = post.readTimeLabel;
  metaP.append(timeEl, dot, readTimeSpan);
  footer.appendChild(metaP);

  if (post.visibleTags.length > 0) {
    const tagList = document.createElement('ul');
    tagList.className = 'flex flex-wrap justify-end gap-1.5';
    tagList.setAttribute('aria-label', 'Post tags');

    post.visibleTags.forEach((tag, tagIndex) => {
      const tagLi = document.createElement('li');
      tagLi.appendChild(
        createTagElement(tag, tagIndex % 2 === 0 ? 'bg-accent' : 'bg-accent2'),
      );
      tagList.appendChild(tagLi);
    });

    if (post.hiddenTags.length > 0 && post.hiddenTagsLabel) {
      const moreLi = document.createElement('li');
      const moreTag = document.createElement('div');
      moreTag.className =
        'text-secondary border-comic border-secondary font-bold bg-accent3 text-xs px-2 py-0.5 rounded-3xl';
      moreTag.title = post.hiddenTags.join(', ');

      const visualCount = document.createElement('span');
      visualCount.setAttribute('aria-hidden', 'true');
      visualCount.textContent = `+${post.hiddenTags.length}`;

      const srLabel = document.createElement('span');
      srLabel.className = 'sr-only';
      srLabel.textContent = post.hiddenTagsLabel;

      moreTag.append(visualCount, srLabel);
      moreLi.appendChild(moreTag);
      tagList.appendChild(moreLi);
    }

    footer.appendChild(tagList);
  }

  content.appendChild(footer);
  article.append(media, content);
  link.appendChild(article);
  li.appendChild(link);
  return li;
}

function renderMemeCard(
  meme: SearchIndexMeme,
  index: number,
): HTMLAnchorElement {
  const link = document.createElement('a');
  link.href = `/memes/${meme.slug}/`;
  link.className =
    'group border-comic border-secondary bg-primary-100 shadow-comic-lg hover:shadow-comic-xl active:shadow-comic flex flex-col gap-2 overflow-hidden p-2 transition-all duration-300 hover:-translate-y-1 active:translate-y-0.5';

  const frame = document.createElement('div');
  frame.className =
    'border-secondary aspect-square w-full overflow-hidden border-2';

  const img = document.createElement('img');
  img.src = meme.imageSrc;
  if (meme.imageSrcSet) img.srcset = meme.imageSrcSet;
  img.sizes =
    '(max-width: 767px) calc(50vw - 2.5rem), (max-width: 1343px) calc(33vw - 2.5rem), 374px';
  img.width = meme.imageWidth;
  img.height = meme.imageHeight;
  img.alt = meme.imageAlt;
  img.loading = index < 4 ? 'eager' : 'lazy';
  img.decoding = index < 4 ? 'sync' : 'async';
  img.className =
    'h-full w-full object-cover transition-transform duration-200 group-hover:scale-105';
  img.style.viewTransitionName = memeImageTransitionName(meme.slug);
  frame.appendChild(img);

  const title = document.createElement('p');
  title.className = 'text-secondary text-sm font-bold';
  title.textContent = meme.title;

  link.append(frame, title);
  return link;
}

function renderPagination(
  container: HTMLElement,
  currentPage: number,
  totalPages: number,
  baseParams: URLSearchParams,
  onNavigate: (targetPage: number) => void,
): void {
  container.replaceChildren();
  if (totalPages <= 1 || currentPage > totalPages) return;

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Pagination');
  nav.className = 'flex flex-col items-center gap-1.5';

  const row = document.createElement('div');
  row.className = 'flex items-center gap-1.5 md:gap-2';

  const makePageLink = (
    targetPage: number,
    label: string,
    classes: string,
    ariaLabel?: string,
  ): HTMLAnchorElement => {
    const a = document.createElement('a');
    a.href = buildPageUrl(baseParams, targetPage);
    a.className = classes;
    a.textContent = label;
    if (ariaLabel) a.setAttribute('aria-label', ariaLabel);
    a.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
      onNavigate(targetPage);
    });
    return a;
  };

  if (currentPage > 1) {
    row.appendChild(
      makePageLink(
        currentPage - 1,
        '←',
        'border-comic border-secondary bg-primary-600 shadow-comic hover:shadow-comic-lg active:shadow-comic-pressed rounded-lg px-3 py-2 font-bold transition-all hover:-translate-y-0.5 active:translate-y-0.5',
        'Previous page',
      ),
    );
  } else {
    const prevDisabled = document.createElement('span');
    prevDisabled.setAttribute('aria-hidden', 'true');
    prevDisabled.className =
      'border-comic border-secondary bg-primary-600 rounded-lg px-3 py-2 font-bold opacity-35';
    prevDisabled.textContent = '←';
    row.appendChild(prevDisabled);
  }

  for (const item of getVisiblePages(currentPage, totalPages)) {
    if (item === 'ellipsis') {
      const span = document.createElement('span');
      span.setAttribute('aria-hidden', 'true');
      span.className = 'text-secondary px-1 opacity-50';
      span.textContent = '…';
      row.appendChild(span);
    } else if (item === currentPage) {
      const current = document.createElement('span');
      current.setAttribute('aria-current', 'page');
      current.className =
        'border-comic border-secondary bg-accent rounded-lg px-3 py-2 text-sm font-bold md:text-base';
      current.textContent = String(item);
      row.appendChild(current);
    } else {
      row.appendChild(
        makePageLink(
          item,
          String(item),
          'border-comic border-secondary bg-primary shadow-comic hover:shadow-comic-lg active:shadow-comic-pressed rounded-lg px-3 py-2 text-sm transition-all hover:-translate-y-0.5 active:translate-y-0.5 md:text-base',
        ),
      );
    }
  }

  if (currentPage < totalPages) {
    row.appendChild(
      makePageLink(
        currentPage + 1,
        '→',
        'border-comic border-secondary bg-primary-600 shadow-comic hover:shadow-comic-lg active:shadow-comic-pressed rounded-lg px-3 py-2 font-bold transition-all hover:-translate-y-0.5 active:translate-y-0.5',
        'Next page',
      ),
    );
  } else {
    const nextDisabled = document.createElement('span');
    nextDisabled.setAttribute('aria-hidden', 'true');
    nextDisabled.className =
      'border-comic border-secondary bg-primary-600 rounded-lg px-3 py-2 font-bold opacity-35';
    nextDisabled.textContent = '→';
    row.appendChild(nextDisabled);
  }

  const caption = document.createElement('p');
  caption.className = 'text-secondary text-sm opacity-60';
  caption.textContent = `Page ${currentPage} of ${totalPages}`;

  nav.append(row, caption);
  container.appendChild(nav);
}

export function initStaticSearch(): void {
  initModernDialogs();

  const searchForm = document.getElementById(
    'search-form',
  ) as HTMLFormElement | null;
  const searchInput = document.getElementById(
    'search-input',
  ) as HTMLInputElement | null;
  const pageSizeSelect = document.getElementById(
    'page-size-select',
  ) as HTMLSelectElement | null;
  const summaryEl = document.getElementById('search-results-summary');
  const resultsEl = document.getElementById('search-results-container');
  const paginationEl = document.getElementById('search-pagination-container');
  const activeTagsContainer = document.getElementById('active-tags-container');

  if (!searchForm || !summaryEl || !resultsEl || !paginationEl) {
    delete document.documentElement.dataset.searchHydrating;
    return;
  }

  function collectCheckedValues(selector: string, attr: string): string[] {
    const values = new Set<string>();
    document
      .querySelectorAll<HTMLInputElement>(`${selector}:checked`)
      .forEach((el) => {
        const val = el.getAttribute(attr);
        if (val) values.add(val);
      });
    return [...values];
  }

  function syncTagPills(): void {
    if (!activeTagsContainer) return;

    const checkedTags = new Set(
      collectCheckedValues('[data-tag-value]', 'data-tag-value'),
    );

    activeTagsContainer.replaceChildren();
    checkedTags.forEach((tag) => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.setAttribute('data-remove-tag', tag);
      pill.className =
        'border-comic border-secondary bg-accent2 text-secondary hover:bg-accent2-700 shrink-0 cursor-pointer rounded-3xl px-3 py-1 text-sm font-bold transition-colors';
      pill.textContent = `${tag} ✕`;
      pill.addEventListener('click', () => {
        removeTag(tag);
      });
      activeTagsContainer.appendChild(pill);
    });

    document.querySelectorAll('[data-tag-trigger-label]').forEach((el) => {
      el.textContent =
        checkedTags.size > 0
          ? `Tags (${checkedTags.size} selected)`
          : 'Select tags...';
    });
  }

  function syncTopicTriggerLabel(): void {
    const checkedTopics = new Set(
      collectCheckedValues('[data-topic-value]', 'data-topic-value'),
    );

    document.querySelectorAll('[data-topic-trigger-label]').forEach((el) => {
      el.textContent =
        checkedTopics.size > 0
          ? `Topics (${checkedTopics.size} selected)`
          : 'Filter by topic...';
    });
  }

  function ensurePageSizeOption(pageSize: number): void {
    if (!pageSizeSelect) return;
    const valueStr = String(pageSize);
    const exists = Array.from(pageSizeSelect.options).some(
      (opt) => opt.value === valueStr,
    );
    if (
      !exists &&
      !PAGE_SIZES.includes(pageSize as (typeof PAGE_SIZES)[number])
    ) {
      const customOption = document.createElement('option');
      customOption.value = valueStr;
      customOption.textContent = valueStr;
      pageSizeSelect.prepend(customOption);
    }
    pageSizeSelect.value = valueStr;
  }

  function syncControlsFromParams(params: SearchParams): void {
    if (searchInput) {
      searchInput.value = params.q ?? '';
    }

    document
      .querySelectorAll<HTMLInputElement>('input[name="type"]')
      .forEach((radio) => {
        radio.checked = radio.value === params.type;
      });

    const activeTagsLower = new Set(
      (params.tags ?? []).map((t) => t.toLowerCase()),
    );
    document
      .querySelectorAll<HTMLInputElement>('[data-tag-value]')
      .forEach((cb) => {
        const val = cb.getAttribute('data-tag-value') ?? '';
        cb.checked = activeTagsLower.has(val.toLowerCase());
      });

    const activeTopicsLower = new Set(
      (params.topics ?? []).map((t) => t.toLowerCase()),
    );
    document
      .querySelectorAll<HTMLInputElement>('[data-topic-value]')
      .forEach((cb) => {
        const val = cb.getAttribute('data-topic-value') ?? '';
        cb.checked = activeTopicsLower.has(val.toLowerCase());
      });

    ensurePageSizeOption(params.pageSize);
    syncTagPills();
    syncTopicTriggerLabel();
  }

  function buildParamsFromControls(targetPage = 1): URLSearchParams {
    const params = new URLSearchParams();

    const q = searchInput?.value.trim() ?? '';
    if (q) params.set('q', q);

    const checkedType = document.querySelector<HTMLInputElement>(
      'input[name="type"]:checked',
    );
    const type = (checkedType?.value ?? 'all') as SearchType;
    if (type !== 'all') params.set('type', type);

    const checkedTags = collectCheckedValues(
      '[data-tag-value]',
      'data-tag-value',
    );
    if (checkedTags.length > 0) params.set('tags', checkedTags.join(','));

    const checkedTopics = collectCheckedValues(
      '[data-topic-value]',
      'data-topic-value',
    );
    if (checkedTopics.length > 0) params.set('topics', checkedTopics.join(','));

    const selectedPageSize = Number(pageSizeSelect?.value ?? DEFAULT_PAGE_SIZE);
    if (
      Number.isInteger(selectedPageSize) &&
      selectedPageSize !== DEFAULT_PAGE_SIZE
    ) {
      params.set('pageSize', String(selectedPageSize));
    }

    if (targetPage > 1) {
      params.set('page', String(targetPage));
    }

    return params;
  }

  function renderError(message: string): void {
    if (!summaryEl || !resultsEl || !paginationEl) return;
    summaryEl.textContent = `Search error: ${message}`;
    resultsEl.replaceChildren();
    paginationEl.replaceChildren();
  }

  function renderResults(
    data: SearchData,
    urlParams: URLSearchParams,
    q?: string,
  ): void {
    if (!summaryEl || !resultsEl || !paginationEl) return;

    const totalResults = data.totalPosts + data.totalMemes;
    const totalPages = Math.max(
      Math.ceil(data.totalPosts / data.pageSize),
      Math.ceil(data.totalMemes / data.pageSize),
      1,
    );
    const isOutOfBounds = data.page > totalPages;

    document.title = q ? `Search: ${q} | DuckyCoding` : 'Search | DuckyCoding';

    summaryEl.textContent =
      totalResults > 0
        ? `Found ${totalResults} result${totalResults !== 1 ? 's' : ''} (${data.totalPosts} post${data.totalPosts !== 1 ? 's' : ''}, ${data.totalMemes} meme${data.totalMemes !== 1 ? 's' : ''})`
        : 'No results found. Try adjusting your search or filters.';

    resultsEl.replaceChildren();

    if (data.posts.length > 0) {
      const postsSection = document.createElement('section');
      postsSection.className = 'mb-8';

      const heading = document.createElement('h2');
      heading.className = 'text-secondary mb-4 text-2xl font-extrabold';
      heading.textContent = 'Posts';

      const ul = document.createElement('ul');
      ul.className = 'grid gap-6';
      data.posts.forEach((post, i) => {
        ul.appendChild(renderPostCard(post, i));
      });

      postsSection.append(heading, ul);
      resultsEl.appendChild(postsSection);
    }

    if (data.memes.length > 0) {
      const memesSection = document.createElement('section');
      memesSection.className = 'mb-8';

      const heading = document.createElement('h2');
      heading.className = 'text-secondary mb-4 text-2xl font-extrabold';
      heading.textContent = 'Memes';

      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-2 gap-4 md:grid-cols-3';
      data.memes.forEach((meme, i) => {
        grid.appendChild(renderMemeCard(meme, i));
      });

      memesSection.append(heading, grid);
      resultsEl.appendChild(memesSection);
    }

    if (isOutOfBounds && totalResults > 0) {
      const box = document.createElement('div');
      box.className = 'py-12 text-center';

      const titleP = document.createElement('p');
      titleP.className = 'text-secondary text-xl font-bold';
      titleP.textContent = `Page ${data.page} doesn't exist`;

      const subP = document.createElement('p');
      subP.className = 'text-secondary mt-2 opacity-60';
      subP.textContent = `There ${totalPages === 1 ? 'is' : 'are'} only ${totalPages} page${totalPages !== 1 ? 's' : ''} of results.`;

      const resetLink = document.createElement('a');
      resetLink.href = buildPageUrl(urlParams, 1);
      resetLink.className =
        'text-accent-700 mt-4 inline-block font-semibold underline';
      resetLink.textContent = 'Go to page 1';
      resetLink.addEventListener('click', (event) => {
        event.preventDefault();
        void runFromControls(1, true);
      });

      box.append(titleP, subP, resetLink);
      resultsEl.appendChild(box);
    } else if (data.posts.length === 0 && data.memes.length === 0) {
      const box = document.createElement('div');
      box.className = 'py-12 text-center';

      const titleP = document.createElement('p');
      titleP.className = 'text-secondary text-xl font-bold';
      titleP.textContent = 'No results found';

      const subP = document.createElement('p');
      subP.className = 'text-secondary mt-2 opacity-60';
      subP.textContent = 'Try a different search term or adjust your filters.';

      box.append(titleP, subP);
      resultsEl.appendChild(box);
    }

    renderPagination(
      paginationEl,
      data.page,
      totalPages,
      urlParams,
      (targetPage) => {
        void runFromControls(targetPage, true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    );
  }

  async function applyUrlParams(
    urlParams: URLSearchParams,
    pushHistory: boolean,
  ): Promise<void> {
    if (pushHistory) {
      window.history.pushState(null, '', buildSearchUrl(urlParams));
    }

    const parsed = parseUrlSearchParams(urlParams);
    if (!parsed.success) {
      renderError(parsed.error);
      return;
    }

    syncControlsFromParams(parsed.data);

    try {
      const index = await fetchSearchIndex();
      const data = executeSearch(index, parsed.data);
      renderResults(data, urlParams, parsed.data.q);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to load search results';
      renderError(message);
    }
  }

  async function runFromControls(
    targetPage: number,
    pushHistory: boolean,
  ): Promise<void> {
    const nextParams = buildParamsFromControls(targetPage);
    await applyUrlParams(nextParams, pushHistory);
  }

  function removeTag(tag: string): void {
    document
      .querySelectorAll<HTMLInputElement>(
        `[data-tag-value="${CSS.escape(tag)}"]`,
      )
      .forEach((cb) => {
        cb.checked = false;
      });
    syncTagPills();
    void runFromControls(1, true);
  }

  // Form submit (Enter key or Search button)
  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    void runFromControls(1, true);
  });

  // Instant update on type tab change or pageSize change
  document
    .querySelectorAll<HTMLInputElement>('input[name="type"]')
    .forEach((radio) => {
      radio.addEventListener('change', () => {
        void runFromControls(1, true);
      });
    });

  pageSizeSelect?.addEventListener('change', () => {
    void runFromControls(1, true);
  });

  // Sync tag checkboxes -> pills + instant search
  document
    .querySelectorAll<HTMLInputElement>('[data-tag-value]')
    .forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        syncTagPills();
        void runFromControls(1, true);
      });
    });

  // Sync mobile dialog + desktop sidebar topic checkboxes + instant search
  document
    .querySelectorAll<HTMLInputElement>('[data-topic-value]')
    .forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        const topic = checkbox.getAttribute('data-topic-value');
        if (!topic) return;
        document
          .querySelectorAll<HTMLInputElement>(
            `[data-topic-value="${CSS.escape(topic)}"]`,
          )
          .forEach((cb) => {
            cb.checked = checkbox.checked;
          });
        syncTopicTriggerLabel();
        void runFromControls(1, true);
      });
    });

  // Pre-warm the tiny JSON index on input focus so the first search is instant
  searchInput?.addEventListener(
    'focus',
    () => {
      void fetchSearchIndex().catch(() => undefined);
    },
    { once: true },
  );

  // Browser back/forward navigation
  window.addEventListener('popstate', () => {
    void applyUrlParams(new URLSearchParams(window.location.search), false);
  });

  async function hydrateInitialSearch(): Promise<void> {
    const initialParams = new URLSearchParams(window.location.search);
    if (initialParams.toString().length === 0) {
      delete document.documentElement.dataset.searchHydrating;
      return;
    }
    try {
      await applyUrlParams(initialParams, false);
    } finally {
      delete document.documentElement.dataset.searchHydrating;
    }
  }

  void hydrateInitialSearch();
}
