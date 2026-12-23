import type { ReactNode } from 'react';

/** The paper's front page, for everything outside a world (#82): signing in, joining, founding a fortress. */
export function FrontPage({ children }: { children: ReactNode }) {
  return (
    <main className="page front">
      <h1 className="nameplate-title">Orc Nonsense</h1>
      <p className="standfirst">A fortress of orcs who never forgive. Meddle, then read about it in the Herald.</p>
      {children}
    </main>
  );
}
