import { openai } from '@ai-sdk/openai';
import { createProviderRegistry } from 'ai';

// Model IDs are "<provider>/<model>", such as "openai/gpt-5-mini".
// To use another provider, install its @ai-sdk/* package and add it to the registry below.
const registry = createProviderRegistry({ openai }, { separator: '/' });

// The registry throws for a provider it does not know, so the cast only skips the literal-type check.
function resolve(id: string) {
  return registry.languageModel(id as `openai/${string}`);
}

export function getModels() {
  return {
    extract: resolve(process.env.FACTCHECK_EXTRACT_MODEL ?? 'openai/gpt-5-mini'),
    judge: resolve(process.env.FACTCHECK_JUDGE_MODEL ?? 'openai/gpt-5'),
  };
}
