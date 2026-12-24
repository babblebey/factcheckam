import { getJson } from 'serpapi';
import { z } from 'zod';
import { RESULTS_PER_CLAIM } from '@/lib/schemas';
import type { SearchOptions, SearchResult } from '@/lib/search/types';

const TIMEOUT_MS = 15000;

const resultItemSchema = z.object({
  title: z.string().optional(),
  link: z.string().optional(),
  snippet: z.string().optional(),
});

const serpApiResponseSchema = z.object({
  error: z.string().optional(),
  organic_results: z.array(resultItemSchema).optional(),
  news_results: z.array(resultItemSchema).optional(),
});

// The SDK rejects with the raw response body on HTTP errors, so pull out SerpApi's message.
// The key travels in the request URL, so it is removed from any message before it's thrown.
function describeError(error: unknown, apiKey: string) {
  const raw = error instanceof Error ? error.message : String(error);
  let message = raw;
  try {
    message = (JSON.parse(raw) as { error?: string }).error ?? raw;
  } catch {
    // Not JSON, so the raw text is the message.
  }
  return message.split(apiKey).join('[redacted]');
}

// News uses Google's news vertical (tbm=nws). Country targeting uses gl, a two-letter country code.
export async function serpApiSearch(query: string, options: SearchOptions = {}): Promise<SearchResult[]> {
  const apiKey = process.env.SERPAPI_API_KEY;
  if (!apiKey) {
    throw new Error('SERPAPI_API_KEY is not set');
  }

  let response: unknown;
  try {
    response = await getJson({
      engine: 'google',
      q: query,
      num: RESULTS_PER_CLAIM,
      api_key: apiKey,
      timeout: TIMEOUT_MS,
      ...(options.news ? { tbm: 'nws' } : {}),
      ...(options.countryCode ? { gl: options.countryCode } : {}),
    });
  } catch (error) {
    throw new Error(`SerpApi request failed: ${describeError(error, apiKey)}`);
  }

  const data = serpApiResponseSchema.parse(response);
  if (data.error) {
    throw new Error(`SerpApi request failed: ${data.error.split(apiKey).join('[redacted]')}`);
  }

  const items = (options.news ? data.news_results : data.organic_results) ?? [];
  return items
    .filter((result): result is { title?: string; link: string; snippet?: string } => Boolean(result.link))
    .slice(0, RESULTS_PER_CLAIM)
    .map((result) => ({
      title: result.title ?? result.link,
      url: result.link,
      snippet: result.snippet ?? '',
    }));
}
