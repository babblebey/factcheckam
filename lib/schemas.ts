import { z } from 'zod';

export const MAX_INPUT_CHARS = 5000;
export const MAX_CLAIMS = 10;
export const RESULTS_PER_CLAIM = 5;

export const VERDICTS = ['True', 'Mostly True', 'Mixed', 'Mostly False', 'False', 'Unverifiable'] as const;

export const verdictSchema = z.enum(VERDICTS);

export const checkRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Enter some text to check.')
    .max(MAX_INPUT_CHARS, `Text must be ${MAX_INPUT_CHARS} characters or fewer.`),
});

export const extractionSchema = z.object({
  claims: z
    .array(
      z.object({
        claim: z.string().describe('A specific, self-contained factual claim that can be searched on its own.'),
        context: z.string().describe('The sentence or passage the claim came from.'),
      }),
    )
    .max(MAX_CLAIMS),
});

export const stanceSchema = z.enum(['supports', 'refutes', 'context']);

export const CATEGORIES = ['Official', 'Academic', 'Wire', 'Broadcast', 'News', 'Reference', 'Blog', 'Social', 'Other'] as const;

export const categorySchema = z.enum(CATEGORIES);

export const judgementSchema = z.object({
  verdict: verdictSchema,
  confidence: z
    .number()
    .int()
    .min(0)
    .max(100)
    .describe('How confident you are in the verdict, from 0 to 100.'),
  explanation: z.string().describe('Two to four sentences explaining the verdict, citing the evidence.'),
  sources: z
    .array(
      z.object({
        url: z.string().describe('A URL copied exactly from the search results.'),
        name: z
          .string()
          .describe(
            'The publisher: the news outlet, website or blog platform name, or the @username of a social media post author. Take it from the result, do not guess.',
          ),
        stance: stanceSchema.describe(
          'supports or refutes if the source settles the claim; context if it is background only.',
        ),
        category: categorySchema.describe('The kind of source it is.'),
        credibility: z
          .number()
          .int()
          .min(0)
          .max(100)
          .describe('How trustworthy this source is in general, from 0 to 100. Not a judgement of the claim.'),
        quote: z
          .string()
          .describe('A short passage copied word for word from the source snippet that says what it communicates about the claim.'),
      }),
    )
    .describe('The search results that bear on the claim.'),
});

export const sourceSchema = z.object({
  name: z.string(),
  title: z.string(),
  url: z.url({ protocol: /^https?$/ }),
  stance: stanceSchema,
  category: categorySchema,
  credibility: z.number().int().min(0).max(100),
  quote: z.string(),
});

export const checkedClaimSchema = z.object({
  claim: z.string(),
  context: z.string(),
  verdict: verdictSchema,
  confidence: z.number().int().min(0).max(100),
  explanation: z.string(),
  sources: z.array(sourceSchema),
});

export const reportSchema = z.object({
  claims: z.array(checkedClaimSchema),
});

export type ExtractedClaim = z.infer<typeof extractionSchema>['claims'][number];
export type Judgement = z.infer<typeof judgementSchema>;
export type Verdict = z.infer<typeof verdictSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type CheckedClaim = z.infer<typeof checkedClaimSchema>;
export type Report = z.infer<typeof reportSchema>;
