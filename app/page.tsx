'use client';

import { useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Intake } from '@/components/Intake';
import { PipelineView } from '@/components/PipelineView';
import { ReportView } from '@/components/ReportView';
import { readEvents } from '@/lib/events';
import type { Report } from '@/lib/schemas';

type Phase = 'idle' | 'running' | 'done';

export default function Home() {
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [claimCount, setClaimCount] = useState<number | null>(null);
  const [progress, setProgress] = useState({ completed: 0, total: 0 });
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPhase('running');
    setError(null);
    setReport(null);
    setClaimCount(null);
    setProgress({ completed: 0, total: 0 });

    try {
      const response = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? 'Something went wrong.');
      }

      let received: Report | null = null;
      for await (const message of readEvents(response.body)) {
        if (message.event === 'claims') setClaimCount(message.count);
        if (message.event === 'verified') setProgress({ completed: message.completed, total: message.total });
        if (message.event === 'report') received = message.report;
        if (message.event === 'error') throw new Error(message.error);
      }

      if (!received) throw new Error('The check ended before a report was returned. Please try again.');
      setReport(received);
      setPhase('done');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not reach the server. Check your connection and try again.');
      setPhase('idle');
    }
  }

  function startNewCheck() {
    setPhase('idle');
    setReport(null);
    setError(null);
  }

  if (phase === 'idle') {
    return (
      <AppShell crumb="New verification">
        <Intake text={text} onTextChange={setText} onSubmit={handleSubmit} error={error} />
      </AppShell>
    );
  }

  if (phase === 'running') {
    return (
      <AppShell crumb="Checking">
        <PipelineView text={text} claimCount={claimCount} completed={progress.completed} total={progress.total} />
      </AppShell>
    );
  }

  return (
    <AppShell
      crumb="Verdicts"
      action={
        <button type="button" className="btn-primary" onClick={startNewCheck}>
          New check
        </button>
      }
    >
      {report && <ReportView report={report} />}
    </AppShell>
  );
}
