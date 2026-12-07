import Link from "next/link";

const TOOLS = [
  {
    href: "/pdf/compress",
    title: "Compress PDF",
    body: "Reduce PDF file size for email and uploads.",
  },
  {
    href: "/pdf/jpg-to-pdf",
    title: "JPG to PDF",
    body: "Turn photos and scans into a single PDF.",
  },
  {
    href: "/pdf/pdf-to-jpg",
    title: "PDF to JPG",
    body: "Export every PDF page as a high-quality image.",
  },
  {
    href: "/pdf/merge",
    title: "Merge PDF",
    body: "Combine several PDFs in the order you want.",
  },
];

export default function MoreTools() {
  return (
    <section className="bg-white px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">More free tools</p>
            <h2 className="section-title mt-3 text-3xl sm:text-4xl">
              Free PDF tools and a web desktop, just as private
            </h2>
          </div>
          <Link href="/pdf" className="text-sm font-bold text-mint hover:text-mint-dark">
            All PDF tools →
          </Link>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="rounded-[18px] border border-black/[0.07] bg-surface p-6 hover:-translate-y-0.5 hover:border-mint/30 hover:bg-white hover:shadow-[var(--shadow-soft)]"
            >
              <h3 className="brand text-lg font-extrabold text-ink">{tool.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{tool.body}</p>
            </Link>
          ))}
        </div>

        <Link
          href="/webdesk"
          className="mt-5 flex flex-col gap-2 rounded-[18px] bg-dark px-7 py-6 text-white hover:bg-dark-2 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>
            <span className="brand block text-lg font-extrabold">WebDesk</span>
            <span className="text-sm text-white/65">
              A personal browser start page: pin favourite sites, keep todos and notes — saved on
              your device.
            </span>
          </span>
          <span className="text-sm font-bold text-mint-bright">Open WebDesk →</span>
        </Link>
      </div>
    </section>
  );
}
