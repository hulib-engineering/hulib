import { parseWeeklyStoryDigestCounts } from './types';

describe('parseWeeklyStoryDigestCounts', () => {
  it('reads the three counts from a valid extraNote', () => {
    expect(parseWeeklyStoryDigestCounts('{"likes":3,"comments":1,"shares":2}'))
      .toEqual({ likes: 3, comments: 1, shares: 2 });
  });

  it.each([
    ['malformed JSON', '{likes:3'],
    ['empty string', ''],
    ['null', null],
    ['JSON null', 'null'],
  ])('falls back to zeros for %s', (_label, extraNote) => {
    expect(parseWeeklyStoryDigestCounts(extraNote)).toEqual({ likes: 0, comments: 0, shares: 0 });
  });

  it('zeroes missing or non-numeric fields only', () => {
    expect(parseWeeklyStoryDigestCounts('{"likes":"3","shares":4}'))
      .toEqual({ likes: 0, comments: 0, shares: 4 });
  });
});
