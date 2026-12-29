import type { ReactNode } from 'react';
import Sticker from './Sticker';

interface HeroProps {
  title: string;
  subtitle: string;
  /** Call-to-action row */
  children: ReactNode;
}

/** Split the headline into a strong lead and a faded tail: "…Calculator | for Skilled…" / "…移民 | EOI…" */
function splitTitle(title: string): [string, string] {
  const at = title.includes(' for ') ? title.indexOf(' for ') : title.indexOf(' EOI');
  return at > 0 ? [title.slice(0, at), title.slice(at + 1)] : [title, ''];
}

/** Put a sticker before the last word (or at the end of an unspaced Chinese run) */
function withSticker(text: string, sticker: ReactNode): ReactNode {
  const at = text.lastIndexOf(' ');
  if (at < 0) return <>{text}{sticker}</>;
  return <>{text.slice(0, at)} <span className="whitespace-nowrap">{sticker} {text.slice(at + 1)}</span></>;
}

/**
 * Centered page headline, shared by the server-rendered skeleton and the live
 * header, so the text does not move when one replaces the other.
 */
export default function Hero({ title, subtitle, children }: HeroProps) {
  const [lead, tail] = splitTitle(title);
  return (
    <header className="mx-auto max-w-[72rem] px-5 pt-16 pb-14 text-center sm:pt-24 sm:pb-20">
      <h1 className="headline m-0 text-[clamp(2.375rem,6.1vw,5rem)] leading-[1.02] text-balance">
        <span className="block">{withSticker(lead, <Sticker set="score" />)}</span>
        {/* The space keeps the h1's text equal to the title */}
        {tail && <>{' '}<span className="headline-tail block">{withSticker(tail, <Sticker set="travel" offset={1300} />)}</span></>}
      </h1>
      <p className="mx-auto mt-6 mb-0 max-w-[40rem] text-base leading-relaxed text-pretty text-muted">{subtitle}</p>
      <div className="mt-8">{children}</div>
    </header>
  );
}
