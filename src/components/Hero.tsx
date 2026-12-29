import type { ReactNode } from 'react';

interface HeroProps {
  title: string;
  subtitle: string;
  /** Play the one-time light sweep over the muted half of the headline */
  sweep?: boolean;
  /** Call-to-action row */
  children: ReactNode;
}

/** Split the headline into a strong lead and a muted tail: "…Calculator | for Skilled…" / "…移民 | EOI…" */
function splitTitle(title: string): [string, string] {
  const at = title.includes(' for ') ? title.indexOf(' for ') : title.indexOf(' EOI');
  return at > 0 ? [title.slice(0, at), title.slice(at)] : [title, ''];
}

/**
 * Centered page headline. Hook-free and shared by the server-rendered skeleton
 * and the live header, so the text does not move when one replaces the other.
 */
export default function Hero({ title, subtitle, sweep, children }: HeroProps) {
  const [lead, tail] = splitTitle(title);
  return (
    <header className="mx-auto max-w-[60rem] px-5 pt-20 pb-20 text-center sm:pt-28 sm:pb-24">
      <h1 className="m-0 text-[clamp(2.25rem,6.2vw,4.25rem)] leading-[1.08] font-medium tracking-[-0.04em] text-balance break-keep text-foreground">
        {lead}
        {tail && <span className={sweep ? 'hero-sweep' : 'text-muted'}>{tail}</span>}
      </h1>
      <p className="mx-auto mt-6 mb-0 max-w-[36rem] text-base leading-relaxed text-pretty text-muted sm:text-lg">{subtitle}</p>
      <div className="mt-9">{children}</div>
    </header>
  );
}
