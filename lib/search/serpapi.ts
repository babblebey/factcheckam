import { z } from 'zod';
import { RESULTS_PER_CLAIM } from '@/lib/schemas';
import type { SearchResult } from '@/lib/search/types';

const SERPAPI_URL = 'https://serpapi.com/search.json';

const serpApiResponseSchema = z.object({
  organic_results: z
    .array(
      z.object({
        title: z.string().optional(),
        link: z.string().optional(),
        snippet: z.string().optional(),
      }),
    )
    .optional(),
});

export async function serpApiSearch(query: string): Promise<SearchResult[]> {
  const apiKey = process.env.SERPAPI_API_KEY;
  if (!apiKey) {
    throw new Error('SERPAPI_API_KEY is not set');
  }

  const url = new URL(SERPAPI_URL);
  url.search = new URLSearchParams({
    engine: 'google',
    q: query,
    num: String(RESULTS_PER_CLAIM),
    api_key: apiKey,
  }).toString();

  const response = await fetch(url, { cache: 'no-store' });
  // The error omits the URL on purpose: it contains the API key.
  if (!response.ok) {
    throw new Error(`SerpApi request failed with status ${response.status}`);
  }

  const data = serpApiResponseSchema.parse(await response.json());
  return (data.organic_results ?? [])
    .filter((result): result is { title?: string; link: string; snippet?: string } => Boolean(result.link))
    .slice(0, RESULTS_PER_CLAIM)
    .map((result) => ({
      title: result.title ?? result.link,
      url: result.link,
      snippet: result.snippet ?? '',
    }));
}
