import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { IconTile } from './Fact';
import { Reveal, order } from './motion';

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
    <Reveal className="grid items-end gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <div>
        <p className="reveal-item m-0 flex items-center gap-2.5 text-base font-medium">
          <Icon aria-hidden="true" className="size-[1.125rem] text-accent" strokeWidth={2.4} />
          {eyebrow}
        </p>
        <h2 className="headline mt-4 mb-0 text-[clamp(2.125rem,4vw,3rem)] leading-none">
          <span className="reveal-line" style={order(1)}>
            <span>{lead}</span>
          </span>
          <span className="reveal-line" style={order(2)}>
            <span className="headline-tail mt-0.5">{tail}</span>
          </span>
        </h2>
      </div>
      {description && (
        <p className="reveal-item m-0 text-base leading-relaxed text-pretty text-muted" style={order(4)}>
          {description}
        </p>
      )}
    </Reveal>
  );
}

/** Title and note at the top of a card inside the calculator window */
export function CardHeading({ icon, title, note }: { icon: LucideIcon; title: string; note?: string }) {
  return (
    <div className="flex items-center gap-3">
      <IconTile icon={icon} />
      <div className="min-w-0">
        <h2 className="m-0 text-base leading-snug font-medium">{title}</h2>
        {note && <p className="m-0 text-sm leading-normal text-muted">{note}</p>}
      </div>
    </div>
  );
}
