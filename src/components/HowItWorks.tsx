export const STEPS = [
  {
    title: "Pick a mode and format",
    body: "Choose Size first, Clarity first or Custom. Set a quality, a target size like 100 KB, a max resolution, and keep the format or convert to WebP.",
  },
  {
    title: "Drop your images",
    body: "Drag and drop up to 20 PNG, JPEG or WebP files. Compression starts instantly in your browser — nothing is uploaded.",
  },
  {
    title: "Download the results",
    body: "Compare the before and after sizes, then save each image or download the whole batch as a single ZIP file.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="bg-white px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow">How it works</p>
          <h2 className="section-title mt-3 text-3xl sm:text-4xl">
            How to compress images online in 3 steps
          </h2>
          <p className="mt-4 text-ink-muted">
            Reduce image file size in seconds — no software to install and no account to create.
          </p>
        </div>

        <ol className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="relative rounded-[20px] border border-black/[0.07] bg-surface p-7 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft)]"
            >
              <span className="brand flex h-11 w-11 items-center justify-center rounded-xl bg-mint text-lg font-extrabold text-white shadow-[0_8px_20px_rgba(229,50,45,0.28)]">
                {index + 1}
              </span>
              <h3 className="brand mt-5 text-xl font-extrabold text-ink">{step.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{step.body}</p>
              {index < STEPS.length - 1 && (
                <span
                  aria-hidden
                  className="absolute top-12 -right-5 hidden h-px w-4 bg-mint/40 md:block"
                />
              )}
            </li>
          ))}
        </ol>

        <div className="mt-10 text-center">
          <a href="#compress" className="btn-mint px-6 py-3 text-sm">
            Compress images now
          </a>
        </div>
      </div>
    </section>
  );
}
