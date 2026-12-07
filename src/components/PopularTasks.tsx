const TASKS = [
  {
    tag: "JPG",
    title: "Compress JPEG",
    body: "Shrink photos and JPG images for the web while keeping skin tones and detail natural.",
  },
  {
    tag: "PNG",
    title: "Compress PNG",
    body: "Make logos, screenshots and UI graphics lighter without losing transparency.",
  },
  {
    tag: "WebP",
    title: "Convert PNG & JPG to WebP",
    body: "Switch Output format to WebP and get modern, much smaller files in the same pass.",
  },
  {
    tag: "KB",
    title: "Compress image to 100KB",
    body: "Set a target such as 200, 100, 50 or 20 KB for forms, portals and email attachments.",
  },
  {
    tag: "PX",
    title: "Resize images",
    body: "Cap the longest side at 4096, 2560, 1920, 1280 or 800 px while you compress.",
  },
  {
    tag: "ZIP",
    title: "Bulk image compressor",
    body: "Optimize up to 20 pictures in one go and download them all as a single ZIP.",
  },
];

export default function PopularTasks() {
  return (
    <section id="tools" className="bg-surface px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="eyebrow">Popular tasks</p>
          <h2 className="section-title mt-3 text-3xl sm:text-4xl">
            One free image compressor, every everyday job
          </h2>
          <p className="mt-4 text-ink-muted">
            Reduce image size, convert formats and resize pictures from the same tool at the top of
            this page.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TASKS.map((task) => (
            <a
              key={task.title}
              href="#compress"
              className="group flex gap-4 rounded-[18px] border border-black/[0.07] bg-white p-6 hover:-translate-y-0.5 hover:border-mint/30 hover:shadow-[var(--shadow-soft)]"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-mint-soft text-[11px] font-extrabold tracking-wide text-mint-dark transition group-hover:bg-mint group-hover:text-white">
                {task.tag}
              </span>
              <div>
                <h3 className="brand text-lg font-extrabold text-ink">{task.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{task.body}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
