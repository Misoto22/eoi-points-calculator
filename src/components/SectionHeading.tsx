import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface SectionHeadingProps {
  icon: LucideIcon;
  /** Plain name of the section, above the headline */
  eyebrow: string;
  lead: string;
  tail: string;
  description?: ReactNode;
}

/** Page-level section opener: eyebrow, two-tone headline, description on the right */
export default function SectionHeading({ icon: Icon, eyebrow, lead, tail, description }: SectionHeadingProps) {
  return (
    <div className="grid items-end gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <div>
        <p className="m-0 flex items-center gap-2.5 text-base font-medium">
          <Icon aria-hidden="true" className="size-[1.125rem] text-accent" strokeWidth={2.4} />
          {eyebrow}
        </p>
        <h2 className="headline mt-4 mb-0 text-[clamp(2.125rem,4vw,3rem)] leading-none">
          <span className="block">{lead}</span>
          <span className="headline-tail mt-0.5 block">{tail}</span>
        </h2>
      </div>
      {description && <p className="m-0 text-base leading-relaxed text-pretty text-muted">{description}</p>}
    </div>
  );
}

/** Title and note at the top of a card inside the calculator window */
export function CardHeading({ title, note }: { title: string; note?: string }) {
  return (
    <div>
      <h2 className="m-0 text-base font-medium">{title}</h2>
      {note && <p className="mt-1 mb-0 max-w-[42rem] text-sm leading-relaxed text-muted">{note}</p>}
    </div>
  );
}
