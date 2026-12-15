import { formatDisplayDate } from '@utils/dates/format-date';
import { formatReadTime } from '@utils/read-time/read-time';

const MAX_VISIBLE_TAGS = 2;

export interface PostCardItem {
  slug: string;
  title: string;
  summary: string;
  author: string;
  publishedAt?: Date | number | null;
  createdAt: Date | number;
  timeToRead: number;
}

interface PostCardPresentationInput {
  publishedAt?: Date | number | null;
  createdAt: Date | number;
  timeToRead: number;
  tags: string[];
  author: string;
}

export interface PostCardPresentation {
  publicationDate: Date;
  publicationDateLabel: string;
  readTimeLabel: string;
  visibleTags: string[];
  hiddenTags: string[];
  hiddenTagCount: number;
  hiddenTagsLabel: string | null;
  authorLabel: string | null;
}

export const getPostCardPresentation = ({
  publishedAt,
  createdAt,
  timeToRead,
  tags,
  author,
}: PostCardPresentationInput): PostCardPresentation => {
  const publicationDate = new Date(publishedAt ?? createdAt);
  const visibleTags = tags.slice(0, MAX_VISIBLE_TAGS);
  const hiddenTags = tags.slice(MAX_VISIBLE_TAGS);
  const hiddenTagCount = hiddenTags.length;

  return {
    publicationDate,
    publicationDateLabel: formatDisplayDate(publicationDate),
    readTimeLabel: formatReadTime(timeToRead, 'long'),
    visibleTags,
    hiddenTags,
    hiddenTagCount,
    hiddenTagsLabel:
      hiddenTagCount > 0
        ? `${hiddenTagCount} more ${hiddenTagCount === 1 ? 'tag' : 'tags'}: ${hiddenTags.join(', ')}`
        : null,
    authorLabel:
      author.toLocaleLowerCase('en-US') === 'duckycoding'
        ? null
        : `By ${author}`,
  };
};
