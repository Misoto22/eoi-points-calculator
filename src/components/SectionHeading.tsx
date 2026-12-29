interface SectionHeadingProps {
  title: string;
  description?: string;
}

export default function SectionHeading({ title, description }: SectionHeadingProps) {
  return (
    <div className="max-w-[44rem]">
      <h2 className="m-0 text-2xl font-medium tracking-[-0.02em] text-foreground">{title}</h2>
      {description && <p className="mt-2 mb-0 text-sm leading-relaxed text-muted">{description}</p>}
    </div>
  );
}
