import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateText } from 'ai';
import { planSearches } from '@/lib/search/plan';

vi.mock('ai', () => ({
  generateText: vi.fn(),
  Output: { object: vi.fn((options: unknown) => options) },
}));

vi.mock('@/lib/llm', () => ({
  getModels: () => ({ extract: 'test-extract', judge: 'test-judge' }),
}));

const claim = { claim: 'Nigeria has the largest economy in Africa.', context: 'Nigeria has the largest economy in Africa.' };

describe('planSearches', () => {
  beforeEach(() => {
    vi.mocked(generateText).mockReset();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('keeps each planned search with its strategy and sets news only for news searches', async () => {
    vi.mocked(generateText).mockResolvedValue({
      output: {
        searches: [
          { strategy: 'general', query: 'Nigeria largest economy Africa', countryCode: '' },
          { strategy: 'news', query: 'Nigeria economy news', countryCode: '' },
          { strategy: 'oppose', query: 'South Africa Egypt Nigeria GDP ranking', countryCode: '' },
        ],
      },
    } as never);

    const planned = await planSearches(claim);

    expect(planned).toEqual([
      { strategy: 'general', query: 'Nigeria largest economy Africa', news: false, countryCode: '' },
      { strategy: 'news', query: 'Nigeria economy news', news: true, countryCode: '' },
      { strategy: 'oppose', query: 'South Africa Egypt Nigeria GDP ranking', news: false, countryCode: '' },
    ]);
  });

  it('drops location searches without a valid country code and removes duplicate queries', async () => {
    vi.mocked(generateText).mockResolvedValue({
      output: {
        searches: [
          { strategy: 'general', query: 'Nigeria GDP', countryCode: '' },
          { strategy: 'general', query: 'nigeria gdp', countryCode: '' },
          { strategy: 'location', query: 'Nigeria economy', countryCode: 'NG' },
          { strategy: 'location', query: 'Lagos economy', countryCode: 'Nigeria' },
        ],
      },
    } as never);

    const planned = await planSearches(claim);

    expect(planned).toEqual([
      { strategy: 'general', query: 'Nigeria GDP', news: false, countryCode: '' },
      { strategy: 'location', query: 'Nigeria economy', news: false, countryCode: 'ng' },
    ]);
  });

  it('falls back to one general search when planning fails', async () => {
    vi.mocked(generateText).mockRejectedValue(new Error('model unavailable'));

    const planned = await planSearches(claim);

    expect(planned).toEqual([{ strategy: 'general', query: claim.claim, news: false, countryCode: '' }]);
  });
});
