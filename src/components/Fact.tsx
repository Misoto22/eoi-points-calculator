import type { ReactNode } from 'react';
import { Info } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/** Small rounded square holding a decorative icon */
export function IconTile({
  icon: Icon,
  className = 'bg-accent-soft text-accent-soft-foreground',
}: {
  icon: LucideIcon;
  className?: string;
}) {
  return (
    <span className={`grid size-8 flex-none place-items-center rounded-[0.625rem] ${className}`} aria-hidden="true">
      <Icon className="size-4" strokeWidth={2.2} />
    </span>
  );
}

/** One short statement led by an icon; several of them replace a paragraph */
export function Fact({ icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-sm leading-snug text-pretty">
      <IconTile icon={icon} className="bg-default text-default-foreground" />
      <span className="min-w-0">{children}</span>
    </div>
  );
}

/** Quiet explanatory line under the thing it explains */
export function Note({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p className={`m-0 flex items-start gap-2 text-xs leading-relaxed text-muted ${className}`}>
      <Info aria-hidden="true" className="mt-[0.2rem] size-3.5 flex-none" strokeWidth={2.2} />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

/** Placeholder of a panel that has nothing to show yet */
export function EmptyState({ icon: Icon, children, danger = false }: { icon: LucideIcon; children: ReactNode; danger?: boolean }) {
  return (
    <div
      className={`mx-auto flex max-w-[26rem] flex-col items-center gap-4 py-10 text-center text-base leading-relaxed text-pretty ${danger ? 'text-danger' : 'text-muted'}`}
    >
      <span className="grid size-12 place-items-center rounded-2xl bg-default" aria-hidden="true">
        <Icon className="size-5" strokeWidth={2.2} />
      </span>
      <p className="m-0">{children}</p>
    </div>
  );
}
