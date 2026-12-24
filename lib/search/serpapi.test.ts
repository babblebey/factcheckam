import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getJson } from 'serpapi';
import { serpApiSearch } from '@/lib/search/serpapi';

vi.mock('serpapi', () => ({
  getJson: vi.fn(),
}));

describe('serpApiSearch', () => {
  beforeEach(() => {
    vi.stubEnv('SERPAPI_API_KEY', 'test-key');
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it('searches Google through the SerpApi SDK', async () => {
    vi.mocked(getJson).mockResolvedValue({ organic_results: [] } as never);

    await serpApiSearch('a claim');

    expect(getJson).toHaveBeenCalledWith(
      expect.objectContaining({ engine: 'google', q: 'a claim', api_key: 'test-key' }),
    );
  });

  it('maps organic results and skips entries without a link', async () => {
    vi.mocked(getJson).mockResolvedValue({
      organic_results: [
        { title: 'A', link: 'https://a.example', snippet: 'About A' },
        { title: 'No link' },
      ],
    } as never);

    const results = await serpApiSearch('a claim');

    expect(results).toEqual([{ title: 'A', url: 'https://a.example', snippet: 'About A' }]);
  });

  it('throws SerpApi\'s message when the request fails, without the API key', async () => {
    vi.mocked(getJson).mockRejectedValue('{"error":"Your plan has no searches left for test-key"}');

    const error = await serpApiSearch('a claim').catch((caught: unknown) => caught);

    expect(String(error)).toContain('no searches left');
    expect(String(error)).not.toContain('test-key');
  });

  it('throws when the response itself carries an error', async () => {
    vi.mocked(getJson).mockResolvedValue({ error: 'Invalid API key.' } as never);

    await expect(serpApiSearch('a claim')).rejects.toThrow('Invalid API key.');
  });
});
