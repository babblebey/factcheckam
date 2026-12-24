import { generateText, Output } from 'ai';
import { getModels } from '@/lib/llm';
import { judgementSchema, type CheckedClaim, type ExtractedClaim } from '@/lib/schemas';
import type { SearchFn, SearchResult } from '@/lib/search/types';
import { fetchPageTitle, headlineFor } from '@/lib/sources/page-title';

const JUDGE_PROMPT = `You are a fact checker. Judge the claim using only the search results provided.
Choose the verdict that best fits the evidence: True, Mostly True, Mixed, Mostly False, False, or Unverifiable.
Use Unverifiable when the results do not settle the claim. Do not use outside knowledge.
Set confidence from 0 to 100 for how sure you are of the verdict.
For each search result that bears on the claim, give:
- its url, copied exactly
- name: the publisher, meaning the news outlet, website or blog platform name, or the @username of a social media post author. Take it from the result's title, URL, or snippet.
- stance: supports, refutes, or context
- category: Official, Academic, Wire, Broadcast, News, Reference, Blog, Social, or Other
- credibility: 0 to 100 for how trustworthy the source is in general, not for this claim
- quote: a short passage copied word for word from that result's snippet that says what it communicates about the claim`;

const DEFAULT_CONCURRENCY = 3;

function formatJudgePrompt(claim: ExtractedClaim, results: SearchResult[]) {
  const evidence = results
    .map((result, index) => `[${index + 1}] ${result.title}\nURL: ${result.url}\nSnippet: ${result.snippet}`)
    .join('\n\n');

  return `Claim: ${claim.claim}\nContext: ${claim.context}\n\nSearch results:\n${evidence}`;
}

const clean = (text: string) => text.replace(/\s+/g, ' ').trim();

// A quote must appear in the snippet. If the model paraphrased, show the snippet instead.
function quoteFrom(quote: string, snippet: string) {
  const verbatim = clean(quote) !== '' && clean(snippet).includes(clean(quote));
  return verbatim ? clean(quote) : clean(snippet);
}

// Used when the model doesn't name the publisher, so the row always has a name.
const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');

export async function verifyClaim(claim: ExtractedClaim, search: SearchFn): Promise<CheckedClaim> {
  const results = await search(claim.claim);
  if (results.length === 0) {
    return {
      ...claim,
      verdict: 'Unverifiable',
      confidence: 0,
      explanation: 'No search results were found for this claim.',
      sources: [],
    };
  }

  const { output } = await generateText({
    model: getModels().judge,
    output: Output.object({ schema: judgementSchema }),
    system: JUDGE_PROMPT,
    prompt: formatJudgePrompt(claim, results),
  });

  // Keep only URLs that came from the search, so the model can't invent sources.
  const matched = output.sources.flatMap((judged) => {
    const result = results.find((candidate) => candidate.url === judged.url);
    return result ? [{ judged, result }] : [];
  });

  // Search titles are cut short, so read each page's own headline when it can be fetched.
  const sources = await Promise.all(
    matched.map(async ({ judged, result }) => {
      const name = clean(judged.name) || hostOf(result.url);
      return {
        name,
        title: headlineFor(await fetchPageTitle(result.url), name) ?? result.title,
        url: result.url,
        stance: judged.stance,
        category: judged.category,
        credibility: judged.credibility,
        quote: quoteFrom(judged.quote, result.snippet),
      };
    }),
  );

  return {
    ...claim,
    verdict: output.verdict,
    confidence: output.confidence,
    explanation: output.explanation,
    sources,
  };
}

export async function verifyClaims(
  claims: ExtractedClaim[],
  search: SearchFn,
  concurrency = DEFAULT_CONCURRENCY,
  onVerified: (completed: number, total: number) => void = () => {},
): Promise<CheckedClaim[]> {
  const checked: CheckedClaim[] = new Array(claims.length);
  let next = 0;
  let completed = 0;

  async function worker() {
    while (next < claims.length) {
      const index = next++;
      checked[index] = await verifyClaim(claims[index], search);
      onVerified(++completed, claims.length);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, claims.length) }, worker));
  return checked;
}
