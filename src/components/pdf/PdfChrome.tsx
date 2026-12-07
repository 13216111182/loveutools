import Link from "next/link";

export function PdfHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link
          href="/pdf"
          className="brand inline-flex items-center gap-2.5 text-[1.4rem] font-extrabold tracking-tight text-ink"
        >
          <span>
            lite<span className="text-mint">pdf</span>
          </span>
          <span className="mt-1.5 rounded-md bg-mint-soft px-2 py-0.5 text-[10px] font-bold tracking-[0.14em] text-mint-dark uppercase">
            free
          </span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm md:flex">
          <Link href="/pdf" className="nav-link">
            All tools
          </Link>
          <a href="#why" className="nav-link">
            Why LitePDF
          </a>
          <a href="#faq" className="nav-link">
            FAQ
          </a>
          <Link href="/" className="nav-link">
            Image compressor
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/webdesk"
            className="cursor-pointer rounded-2xl border border-mint/30 bg-mint-soft px-4 py-2 text-sm font-bold text-mint-dark hover:bg-mint hover:text-white"
          >
            WebDesk
          </Link>
          <Link href="/pdf" className="btn-mint hidden cursor-pointer px-4 py-2 text-sm sm:inline-flex">
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}

const FOOTER_GROUPS = [
  { title: "Organize", links: [["Merge PDF", "merge"], ["Split PDF", "split"], ["Organize PDF", "organize"], ["Scan to PDF", "scan"]] },
  { title: "Convert", links: [["PDF to Word", "pdf-to-word"], ["PDF to JPG", "pdf-to-jpg"], ["Word to PDF", "word-to-pdf"], ["JPG to PDF", "jpg-to-pdf"]] },
  { title: "Edit & secure", links: [["Compress PDF", "compress"], ["Edit PDF", "edit"], ["Sign PDF", "sign"], ["Protect PDF", "protect"]] },
];

export function PdfFooter() {
  return (
    <footer className="relative overflow-hidden bg-dark px-5 py-14 text-white/60">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(229,50,45,0.55),transparent)]" />
      <div className="pointer-events-none absolute -top-24 left-1/2 h-40 w-[36rem] -translate-x-1/2 rounded-full bg-mint/10 blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <p className="brand text-xl font-extrabold text-white">
            lite<span className="text-mint">pdf</span>
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/55">
            Every PDF tool you need, free and private. Files are processed in your browser and never uploaded.
          </p>
          <Link href="/" className="mt-4 inline-block text-sm font-semibold text-white/70 hover:text-mint">
            Try the LiteImg image compressor →
          </Link>
        </div>
        {FOOTER_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="text-[11px] font-bold tracking-[0.18em] text-white/35 uppercase">{group.title}</p>
            <div className="mt-4 flex flex-col gap-2.5 text-sm font-semibold">
              {group.links.map(([label, id]) => (
                <Link key={id} href={`/pdf/${id}`} className="cursor-pointer hover:text-mint">
                  {label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="relative mx-auto mt-12 flex max-w-6xl flex-col gap-2 border-t border-white/10 pt-6 text-xs text-white/35 sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 LiteImg. PDFs are processed locally in your browser.</p>
        <Link href="/pdf" className="cursor-pointer font-semibold text-white/55 hover:text-mint">
          Back to tools ↑
        </Link>
      </div>
    </footer>
  );
}
