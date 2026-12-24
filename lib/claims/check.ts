import type { CheckEvent } from '@/lib/events';
import type { Report } from '@/lib/schemas';
import type { SearchFn } from '@/lib/search/types';
import { extractClaims } from '@/lib/claims/extract';
import { verifyClaims } from '@/lib/claims/verify';

export async function checkText(
  text: string,
  search: SearchFn,
  onEvent: (event: CheckEvent) => void = () => {},
): Promise<Report> {
  const claims = await extractClaims(text);
  onEvent({ event: 'claims', count: claims.length });
  if (claims.length === 0) {
    return { claims: [] };
  }

  const checked = await verifyClaims(claims, search, undefined, (completed, total) =>
    onEvent({ event: 'verified', completed, total }),
  );
  return { claims: checked };
}
