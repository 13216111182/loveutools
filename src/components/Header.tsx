import Link from "next/link";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between px-5 sm:px-8">
        <a
          href="#compress"
          className="brand inline-flex items-center gap-2.5 text-[1.4rem] font-extrabold tracking-tight text-ink"
        >
          <span>
            lite<span className="text-mint">img</span>
          </span>
          <span className="mt-1.5 rounded-md bg-mint-soft px-2 py-0.5 text-[10px] font-bold tracking-[0.14em] text-mint-dark uppercase">
            free
          </span>
        </a>
        <nav className="hidden items-center gap-8 text-sm md:flex">
          <a href="#compress" className="nav-link">
            Compress
          </a>
          <a href="#how" className="nav-link">
            How it works
          </a>
          <a href="#tools" className="nav-link">
            Features
          </a>
          <a href="#formats" className="nav-link">
            Formats
          </a>
          <a href="#faq" className="nav-link">
            FAQ
          </a>
          <Link href="/pdf" className="nav-link">
            PDF tools
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/webdesk"
            className="cursor-pointer rounded-2xl border border-mint/30 bg-mint-soft px-4 py-2 text-sm font-bold text-mint-dark hover:bg-mint hover:text-white"
          >
            WebDesk
          </Link>
          <a href="#compress" className="btn-mint hidden cursor-pointer px-4 py-2 text-sm sm:inline-flex">
            Start free
          </a>
        </div>
      </div>
    </header>
  );
}
