import type { Verdict } from '@/lib/schemas';

export function VerdictStamp({ verdict }: { verdict: Verdict }) {
  return (
    <span className="stamp" data-verdict={verdict}>
      {verdict}
    </span>
  );
}
