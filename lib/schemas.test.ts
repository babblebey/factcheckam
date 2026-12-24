import { describe, expect, it } from 'vitest';
import { checkRequestSchema, MAX_INPUT_CHARS, sourceSchema } from '@/lib/schemas';

const source = {
  name: 'Example Times',
  title: 'A',
  url: 'https://example.com/a',
  stance: 'supports',
  category: 'Official',
  credibility: 95,
  quote: 'A says so.',
};

describe('checkRequestSchema', () => {
  it('trims valid text', () => {
    expect(checkRequestSchema.parse({ text: '  The sky is blue.  ' })).toEqual({ text: 'The sky is blue.' });
  });

  it('rejects blank text', () => {
    const result = checkRequestSchema.safeParse({ text: '   ' });
    expect(result.success).toBe(false);
  });

  it('rejects text over the character cap', () => {
    const result = checkRequestSchema.safeParse({ text: 'a'.repeat(MAX_INPUT_CHARS + 1) });
    expect(result.success).toBe(false);
  });
});

describe('sourceSchema', () => {
  it('accepts http and https URLs', () => {
    expect(sourceSchema.safeParse(source).success).toBe(true);
    expect(sourceSchema.safeParse({ ...source, url: 'http://example.com/a' }).success).toBe(true);
  });

  it('rejects non-http URLs', () => {
    expect(sourceSchema.safeParse({ ...source, url: 'javascript:alert(1)' }).success).toBe(false);
  });

  it('rejects unknown stances', () => {
    expect(sourceSchema.safeParse({ ...source, stance: 'maybe' }).success).toBe(false);
  });

  it('rejects unknown categories', () => {
    expect(sourceSchema.safeParse({ ...source, category: 'Rumour' }).success).toBe(false);
  });

  it('rejects credibility outside 0 to 100', () => {
    expect(sourceSchema.safeParse({ ...source, credibility: 101 }).success).toBe(false);
  });
});
