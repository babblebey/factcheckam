'use client';

import { useState } from 'react';
import { VerdictStamp } from '@/components/VerdictStamp';
import type { CheckedClaim, Source } from '@/lib/schemas';

const STANCE_LABEL: Record<Source['stance'], string> = {
  supports: 'Supports',
  refutes: 'Refutes',
  context: 'Context',
};

function summarize(sources: Source[]) {
  if (sources.length === 0) return 'No sources examined';

  const counts = { supports: 0, refutes: 0, context: 0 };
  for (const source of sources) counts[source.stance]++;

  const parts = (Object.keys(counts) as Array<keyof typeof counts>)
    .filter((stance) => counts[stance] > 0)
    .map((stance) => `${counts[stance]} ${stance === 'supports' ? 'support' : stance === 'refutes' ? 'refute' : 'context'}`);

  return `${sources.length} sources examined: ${parts.join(', ')}`;
}

function copyText(item: CheckedClaim) {
  return [
    `"${item.claim}"`,
    `Verdict: ${item.verdict} (${item.confidence}/100 confidence)`,
    '',
    item.explanation,
    '',
    'Sources:',
    ...item.sources.map((source, index) => `[${index + 1}] ${source.name}, "${source.title}" - ${source.url}`),
  ].join('\n');
}

export function VerdictSheet({ index, total, item }: { index: number; total: number; item: CheckedClaim }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(copyText(item));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <article className="sheet">
      <p className="eyebrow">
        <span className="accent">Claim {String(index).padStart(2, '0')}</span>{' '}
        <span className="muted">of {String(total).padStart(2, '0')}</span>
      </p>
      <h2 className="claim-headline">&ldquo;{item.claim}&rdquo;</h2>

      <div className="verdict-bar">
        <VerdictStamp verdict={item.verdict} />
        <div className="score">
          <span className="score-num">{item.confidence}</span>
          <span className="score-den">/100</span>
          <span className="score-label">confidence</span>
        </div>
        <p className="verdict-summary">{summarize(item.sources)}</p>
      </div>

      <div className="sheet-grid">
        <div>
          <p className="label">Finding</p>
          <p className="finding">{item.explanation}</p>

          {item.sources.length > 0 && (
            <>
              <p className="label">Evidence — click to expand</p>
              <ol className="evidence">
                {item.sources.map((source, sourceIndex) => (
                  <li key={source.url}>
                    <details>
                      <summary>
                        <span className="ev-num">{sourceIndex + 1}</span>
                        <div className="ev-main">
                          <div className="ev-head">
                            <span className="ev-title">{source.name}</span>
                            <span
                              className="ev-meta"
                              title="Credibility of the source in general, 0 to 100, estimated by AI"
                            >
                              {source.category} · CRED {source.credibility}
                            </span>
                          </div>
                          {source.quote && <p className="ev-quote">&ldquo;{source.quote}&rdquo;</p>}
                        </div>
                        <span className="stance" data-stance={source.stance}>
                          {STANCE_LABEL[source.stance]}
                        </span>
                        <span className="ev-toggle" aria-hidden="true">
                          +
                        </span>
                      </summary>
                      <div className="ev-body">
                        <p className="ev-page">{source.title}</p>
                        <a href={source.url} target="_blank" rel="noopener noreferrer">
                          {new URL(source.url).hostname}
                        </a>
                      </div>
                    </details>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>

        <aside className="sheet-aside">
          <p className="label">Source sentence</p>
          <blockquote className="aside-quote">{item.context}</blockquote>
          <button type="button" className="btn-secondary" onClick={handleCopy}>
            {copied ? 'Copied' : 'Copy with citations'}
          </button>
        </aside>
      </div>
    </article>
  );
}
