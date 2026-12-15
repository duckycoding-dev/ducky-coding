import { describe, expect, it } from 'vitest';

import { formatDisplayDate, formatIsoDate } from './format-date';

describe('formatDisplayDate', () => {
  it('formats dates deterministically in UTC en-GB format', () => {
    expect(formatDisplayDate(new Date('2025-06-04T08:48:53.000Z'))).toBe(
      '4 Jun 2025',
    );
    expect(formatDisplayDate(Date.UTC(2025, 5, 11, 15, 54, 39))).toBe(
      '11 Jun 2025',
    );
  });
});

describe('formatIsoDate', () => {
  it('always zero-pads month and day for valid HTML datetime attributes', () => {
    expect(formatIsoDate(new Date('2025-06-04T08:48:53.000Z'))).toBe(
      '2025-06-04',
    );
    expect(formatIsoDate(Date.UTC(2025, 0, 9))).toBe('2025-01-09');
  });
});
