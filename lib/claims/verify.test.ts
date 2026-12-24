import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateText } from 'ai';
import { verifyClaim, verifyClaims } from '@/lib/claims/verify';
import { fetchPageTitle } from '@/lib/sources/page-title';
import type { SearchResult } from '@/lib/search/types';

vi.mock('ai', () => ({
  generateText: vi.fn(),
  Output: { object: vi.fn((options: unknown) => options) },
}));

vi.mock('@/lib/llm', () => ({
  getModels: () => ({ extract: 'test-extract', judge: 'test-judge' }),
}));

vi.mock('@/lib/sources/page-title', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/sources/page-title')>()),
  fetchPageTitle: vi.fn().mockResolvedValue(null),
}));

const results: SearchResult[] = [
  { title: 'Source A', url: 'https://a.example/1', snippet: 'A says yes.  It is  true.' },
  { title: 'Source B', url: 'https://b.example/2', snippet: 'B says no' },
];

const claim = { claim: 'The sky is blue.', context: 'The sky is blue.' };

function judged(sources: unknown[]) {
  vi.mocked(generateText).mockResolvedValue({
    output: { verdict: 'True', confidence: 90, explanation: 'Supported by source A.', sources },
  } as never);
}

describe('verifyClaim', () => {
  beforeEach(() => {
    vi.mocked(generateText).mockReset();
  });

  it('keeps only sources that came from the search results', async () => {
    judged([
      {
        url: 'https://a.example/1',
        name: 'Journal A',
        stance: 'supports',
        category: 'Academic',
        credibility: 88,
        quote: 'A says yes.',
      },
      {
        url: 'https://invented.example/x',
        name: 'Invented',
        stance: 'refutes',
        category: 'Blog',
        credibility: 10,
        quote: 'Made up.',
      },
    ]);

    const checked = await verifyClaim(claim, vi.fn().mockResolvedValue(results));

    expect(checked.verdict).toBe('True');
    expect(checked.confidence).toBe(90);
    expect(checked.sources).toEqual([
      {
        name: 'Journal A',
        title: 'Source A',
        url: 'https://a.example/1',
        stance: 'supports',
        category: 'Academic',
        credibility: 88,
        quote: 'A says yes.',
      },
    ]);
  });

  it('shows the snippet instead of a quote that is not in it', async () => {
    judged([
      {
        url: 'https://a.example/1',
        name: 'Daily A',
        stance: 'supports',
        category: 'News',
        credibility: 70,
        quote: 'A paraphrase the model wrote.',
      },
    ]);

    const checked = await verifyClaim(claim, vi.fn().mockResolvedValue(results));

    expect(checked.sources[0].quote).toBe('A says yes. It is true.');
  });

  it('falls back to the domain when the model names no publisher', async () => {
    judged([
      {
        url: 'https://www.a.example/1',
        name: '  ',
        stance: 'context',
        category: 'Other',
        credibility: 50,
        quote: 'A says yes.',
      },
    ]);
    const withWww: SearchResult[] = [{ title: 'Source A', url: 'https://www.a.example/1', snippet: 'A says yes.' }];

    const checked = await verifyClaim(claim, vi.fn().mockResolvedValue(withWww));

    expect(checked.sources[0].name).toBe('a.example');
  });

  it('uses the full page title when the page can be read', async () => {
    vi.mocked(fetchPageTitle).mockResolvedValueOnce('The Full Headline Of The Article');
    judged([
      {
        url: 'https://a.example/1',
        name: 'Journal A',
        stance: 'supports',
        category: 'News',
        credibility: 70,
        quote: 'A says yes.',
      },
    ]);

    const checked = await verifyClaim(claim, vi.fn().mockResolvedValue(results));

    expect(checked.sources[0].title).toBe('The Full Headline Of The Article');
  });

  it('falls back to the search title when the page cannot be read', async () => {
    judged([
      {
        url: 'https://a.example/1',
        name: 'Journal A',
        stance: 'supports',
        category: 'News',
        credibility: 70,
        quote: 'A says yes.',
      },
    ]);

    const checked = await verifyClaim(claim, vi.fn().mockResolvedValue(results));

    expect(checked.sources[0].title).toBe('Source A');
  });

  it('returns Unverifiable without calling the judge when there are no results', async () => {
    const checked = await verifyClaim(claim, vi.fn().mockResolvedValue([]));

    expect(checked.verdict).toBe('Unverifiable');
    expect(checked.confidence).toBe(0);
    expect(checked.sources).toEqual([]);
    expect(generateText).not.toHaveBeenCalled();
  });
});

describe('verifyClaims', () => {
  it('keeps the input order and never runs more searches than the concurrency limit', async () => {
    let active = 0;
    let peak = 0;
    const search = vi.fn(async () => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active--;
      return [];
    });
    const claims = ['one', 'two', 'three', 'four', 'five'].map((name) => ({ claim: name, context: name }));

    const checked = await verifyClaims(claims, search, 2);

    expect(checked.map((item) => item.claim)).toEqual(['one', 'two', 'three', 'four', 'five']);
    expect(peak).toBeLessThanOrEqual(2);
  });

  it('reports progress after each claim finishes', async () => {
    const claims = [{ claim: 'a', context: 'a' }, { claim: 'b', context: 'b' }];
    const progress: Array<[number, number]> = [];

    await verifyClaims(claims, vi.fn().mockResolvedValue([]), 2, (completed, total) => progress.push([completed, total]));

    expect(progress).toEqual([
      [1, 2],
      [2, 2],
    ]);
  });
});
