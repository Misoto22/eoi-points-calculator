interface HeroTitleProps {
  title: string;
  /** Play the one-time light sweep over the muted half */
  sweep?: boolean;
}

/** Split the headline into a strong lead and a muted tail: "…Calculator | for Skilled…" / "…移民 | EOI…" */
function splitTitle(title: string): [string, string] {
  const at = title.includes(' for ') ? title.indexOf(' for ') : title.indexOf(' EOI');
  return at > 0 ? [title.slice(0, at), title.slice(at)] : [title, ''];
}

/** Two-tone page headline. No hooks, so the server-rendered skeleton can use it too. */
export default function HeroTitle({ title, sweep }: HeroTitleProps) {
  const [lead, tail] = splitTitle(title);
  return (
    <h1 className="m-0 text-[clamp(2.25rem,6.2vw,4.25rem)] leading-[1.08] font-medium tracking-[-0.04em] text-balance break-keep text-foreground">
      {lead}
      {tail && <span className={sweep ? 'hero-sweep' : 'text-muted'}>{tail}</span>}
    </h1>
  );
}
