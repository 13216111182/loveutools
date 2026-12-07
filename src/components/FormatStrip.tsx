const FORMATS = [
  { name: "PNG", note: "Transparency ready" },
  { name: "JPEG", note: "Photo friendly" },
  { name: "WebP", note: "Modern & tiny" },
];

export default function FormatStrip() {
  return (
    <section className="relative overflow-hidden border-y border-black/[0.06] bg-surface px-5 py-11 sm:px-8">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(229,50,45,0.35),transparent)]" />
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-7 lg:flex-row lg:justify-between">
        <p className="max-w-sm text-center text-sm leading-relaxed font-medium text-ink-muted lg:text-left">
          Built for the formats you actually ship — compress or convert in one pass.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {FORMATS.map((format, index) => (
            <div key={format.name} className="flex items-center gap-2.5">
              {index > 0 && (
                <span className="mx-1 hidden h-4 w-px bg-black/10 sm:block" aria-hidden />
              )}
              <div className="inline-flex items-center gap-2.5 rounded-md border border-black/[0.07] bg-white px-3.5 py-2 shadow-[0_1px_2px_rgba(18,20,29,0.04)]">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-mint-soft text-[10px] font-extrabold tracking-wide text-mint-dark">
                  {format.name.slice(0, 1)}
                </span>
                <span className="brand text-sm font-extrabold tracking-wide text-ink">
                  {format.name}
                </span>
                <span className="text-xs font-medium text-ink-muted">{format.note}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
