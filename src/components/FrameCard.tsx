import type { ReactNode } from 'react';

/** White card with an inset gray well on top and plain content below */
export default function FrameCard({ well, children, className = '' }: { well: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={`rounded-[1.75rem] bg-surface p-1.5 shadow-surface ring-1 ring-border/50 ${className}`}>
      <div className="rounded-[1.4rem] bg-background p-4 sm:p-7">{well}</div>
      {children && <div className="px-4 pt-4 pb-4 sm:px-7 sm:pt-5 sm:pb-6">{children}</div>}
    </div>
  );
}
