import type { ReactNode } from 'react';

export function AppShell({ crumb, action, children }: { crumb: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="wordmark">Factcheck Am</span>
        </div>
        <p className="crumb">
          Fact Check / <span>{crumb}</span>
        </p>
        {action}
      </header>
      <main className="content">{children}</main>
    </div>
  );
}
