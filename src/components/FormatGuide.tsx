const ROWS = [
  {
    format: "JPEG / JPG",
    bestFor: "Photos, banners, product shots",
    transparency: "No",
    tip: "Use Size first or a target size like 100 KB for the biggest savings.",
  },
  {
    format: "PNG",
    bestFor: "Logos, icons, screenshots, UI",
    transparency: "Yes",
    tip: "Keep PNG for sharp edges, or convert to WebP to cut size further.",
  },
  {
    format: "WebP",
    bestFor: "Almost everything on modern websites",
    transparency: "Yes",
    tip: "Usually 25–35% smaller than JPEG/PNG at similar quality.",
  },
];

export default function FormatGuide() {
  return (
    <section id="formats" className="bg-white px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="eyebrow">Format guide</p>
          <h2 className="section-title mt-3 text-3xl sm:text-4xl">
            PNG vs JPEG vs WebP: which format should you use?
          </h2>
          <p className="mt-4 text-ink-muted">
            Picking the right format is half of image optimization. Here is a quick cheat sheet.
          </p>
        </div>

        <div className="mt-10 overflow-x-auto rounded-[18px] border border-black/[0.08]">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead className="bg-surface text-[12px] font-extrabold tracking-[0.12em] text-ink-muted uppercase">
              <tr>
                <th scope="col" className="px-6 py-4">Format</th>
                <th scope="col" className="px-6 py-4">Best for</th>
                <th scope="col" className="px-6 py-4">Transparency</th>
                <th scope="col" className="px-6 py-4">LiteImg tip</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.format} className="border-t border-black/[0.06]">
                  <th scope="row" className="brand px-6 py-5 text-base font-extrabold text-ink">
                    {row.format}
                  </th>
                  <td className="px-6 py-5 text-ink-body">{row.bestFor}</td>
                  <td className="px-6 py-5">
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                        row.transparency === "Yes"
                          ? "bg-mint-soft text-mint-dark"
                          : "bg-black/[0.05] text-ink-muted"
                      }`}
                    >
                      {row.transparency}
                    </span>
                  </td>
                  <td className="px-6 py-5 text-ink-muted">{row.tip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
