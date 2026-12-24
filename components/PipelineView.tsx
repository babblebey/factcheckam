type Stage = 'queued' | 'running' | 'done';

export function PipelineView({
  text,
  claimCount,
  completed,
  total,
}: {
  text: string;
  claimCount: number | null;
  completed: number;
  total: number;
}) {
  const extract: Stage = claimCount === null ? 'running' : 'done';
  const verify: Stage = claimCount === null ? 'queued' : total === 0 || completed === total ? 'done' : 'running';
  const verdict: Stage = claimCount !== null && total > 0 && completed === total ? 'running' : 'queued';

  return (
    <section className="pipeline">
      <p className="eyebrow">
        <span className="accent">Checking</span>
      </p>
      <blockquote className="quoted">{text}</blockquote>

      <ol className="stages">
        <li data-status={extract}>
          <span className="stage-num">01</span>
          <span>Extracting checkable claims</span>
          <span className="stage-status">{stageLabel(extract, claimCount === null ? null : `${claimCount} found`)}</span>
        </li>
        <li data-status={verify}>
          <span className="stage-num">02</span>
          <span>Searching sources and judging each claim</span>
          <span className="stage-status">
            {stageLabel(verify, total > 0 ? `${completed} of ${total}` : null)}
          </span>
        </li>
        <li data-status={verdict}>
          <span className="stage-num">03</span>
          <span>Writing verdicts</span>
          <span className="stage-status">{stageLabel(verdict, null)}</span>
        </li>
      </ol>

      <div aria-hidden="true">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    </section>
  );
}

function stageLabel(stage: Stage, detail: string | null) {
  const label = stage === 'done' ? 'Done' : stage === 'running' ? 'Running' : 'Queued';
  return detail ? `${label} · ${detail}` : label;
}
