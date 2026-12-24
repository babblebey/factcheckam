import { afterEach, describe, expect, it, vi } from 'vitest';
import { serpApiSearch } from '@/lib/search/serpapi';

describe('serpApiSearch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('maps organic results and skips entries without a link', async () => {
    vi.stubEnv('SERPAPI_API_KEY', 'test-key');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            organic_results: [
              { title: 'A', link: 'https://a.example', snippet: 'About A' },
              { title: 'No link' },
            ],
          }),
        ),
      ),
    );

    const results = await serpApiSearch('a claim');

    expect(results).toEqual([{ title: 'A', url: 'https://a.example', snippet: 'About A' }]);
  });

  it('throws without exposing the API key when SerpApi fails', async () => {
    vi.stubEnv('SERPAPI_API_KEY', 'secret-key');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('quota exceeded', { status: 429 })));

    const error = await serpApiSearch('a claim').catch((caught: unknown) => caught);

    expect(String(error)).toContain('status 429');
    expect(String(error)).not.toContain('secret-key');
  });
});
