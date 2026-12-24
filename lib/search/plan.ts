import { generateText, Output } from 'ai';
import { z } from 'zod';
import { getModels } from '@/lib/llm';
import type { ExtractedClaim } from '@/lib/schemas';

export const STRATEGIES = ['general', 'news', 'support', 'oppose', 'authoritative', 'location'] as const;
export type Strategy = (typeof STRATEGIES)[number];

export type PlannedSearch = {
  strategy: Strategy;
  query: string;
  news: boolean;
  countryCode: string;
};

const MAX_SEARCHES = 6;

const PLAN_PROMPT = `You plan web searches to check a factual claim. Write these searches:
- general: a neutral query that finds what sources say about the claim
- news: a query for recent reporting on the claim
- support: a query that looks for evidence the claim is true
- oppose: a query that looks for evidence the claim is false, such as a comparison, a rival figure, or a correction
- authoritative: a query restricted with site: to an official or primary source for the claim, such as a government agency, central bank, international body, or academic institution
- location: only if the claim is about a specific country or region. Set countryCode to its lowercase ISO 3166-1 alpha-2 code. Leave countryCode empty for every other strategy.
Keep each query under 12 words. Include the current year in queries about statistics or rankings.`;

const planSchema = z.object({
  searches: z
    .array(
      z.object({
        strategy: z.enum(STRATEGIES).describe('Which kind of search this is.'),
        query: z.string().describe('The search query.'),
        countryCode: z
          .string()
          .describe('Two-letter lowercase country code for location searches. Empty for every other strategy.'),
      }),
    )
    .min(1)
    .max(MAX_SEARCHES),
});

const fallbackSearch = (claim: ExtractedClaim): PlannedSearch[] => [
  { strategy: 'general', query: claim.claim, news: false, countryCode: '' },
];

// Falls back to one general search when planning fails, so a planning error can't stop the check.
export async function planSearches(claim: ExtractedClaim): Promise<PlannedSearch[]> {
  try {
    const { output } = await generateText({
      model: getModels().extract,
      output: Output.object({ schema: planSchema }),
      system: PLAN_PROMPT,
      prompt: `Claim: ${claim.claim}\nContext: ${claim.context}`,
    });

    const seen = new Set<string>();
    const planned = output.searches.flatMap((search): PlannedSearch[] => {
      const countryCode = search.strategy === 'location' ? search.countryCode.trim().toLowerCase() : '';
      const query = search.query.trim();
      const key = query.toLowerCase();
      if (!query || seen.has(key)) return [];
      if (search.strategy === 'location' && !/^[a-z]{2}$/.test(countryCode)) return [];

      seen.add(key);
      return [{ strategy: search.strategy, query, news: search.strategy === 'news', countryCode }];
    });

    return planned.length > 0 ? planned : fallbackSearch(claim);
  } catch (error) {
    console.warn('Search planning failed, using one general search', error);
    return fallbackSearch(claim);
  }
}
