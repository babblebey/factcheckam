import { generateText, Output } from 'ai';
import { getModels } from '@/lib/llm';
import { extractionSchema, type ExtractedClaim } from '@/lib/schemas';

const EXTRACT_PROMPT = `Extract the specific, checkable factual claims from the user's text.
Skip opinions, predictions, questions, and rhetorical statements.
Rewrite each claim so it stands alone and can be searched without the surrounding text.
Return at most 10 claims. If there are none, return an empty list.`;

export async function extractClaims(text: string): Promise<ExtractedClaim[]> {
  const { output } = await generateText({
    model: getModels().extract,
    output: Output.object({ schema: extractionSchema }),
    system: EXTRACT_PROMPT,
    prompt: text,
  });

  return output.claims;
}
