/** Brand mark (the app icon's steps and dot) with the wordmark */
export default function Logo() {
  return (
    <span className="flex items-center gap-2 font-display text-xl leading-none font-medium tracking-[-0.03em] whitespace-nowrap">
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
        <path d="M2 15a2 2 0 0 1 2-2h6V9a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" fill="currentColor" />
        <circle cx="16" cy="3" r="2.6" fill="var(--accent)" />
      </svg>
      EOI Points
    </span>
  );
}
