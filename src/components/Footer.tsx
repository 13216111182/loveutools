import Link from "next/link";

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-dark px-5 py-14 text-white/60">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(229,50,45,0.55),transparent)]" />
      <div className="pointer-events-none absolute -top-24 left-1/2 h-40 w-[36rem] -translate-x-1/2 rounded-full bg-mint/10 blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl gap-10 sm:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <p className="brand text-xl font-extrabold text-white">
            lite<span className="text-mint">img</span>
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/55">
            Free online image compressor for PNG, JPEG and WebP. Reduce image size, resize and
            convert to WebP — private by design, images stay in your browser.
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] text-white/35 uppercase">Product</p>
          <div className="mt-4 flex flex-col gap-2.5 text-sm font-semibold">
            <a href="#compress" className="cursor-pointer hover:text-mint">
              Compress
            </a>
            <a href="#how" className="cursor-pointer hover:text-mint">
              How it works
            </a>
            <a href="#formats" className="cursor-pointer hover:text-mint">
              PNG vs JPEG vs WebP
            </a>
            <a href="#faq" className="cursor-pointer hover:text-mint">
              FAQ
            </a>
          </div>
        </div>
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] text-white/35 uppercase">More tools</p>
          <div className="mt-4 flex flex-col gap-2.5 text-sm font-semibold">
            <Link href="/pdf" className="hover:text-mint">
              PDF tools
            </Link>
            <Link href="/pdf/compress" className="hover:text-mint">
              Compress PDF
            </Link>
            <Link href="/pdf/jpg-to-pdf" className="hover:text-mint">
              JPG to PDF
            </Link>
            <Link href="/webdesk" className="hover:text-mint">
              WebDesk
            </Link>
          </div>
        </div>
      </div>

      <div className="relative mx-auto mt-12 flex max-w-6xl flex-col gap-2 border-t border-white/10 pt-6 text-xs text-white/35 sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 LiteImg. Images are processed locally in your browser.</p>
        <a href="#compress" className="cursor-pointer font-semibold text-white/55 hover:text-mint">
          Back to compress ↑
        </a>
      </div>
    </footer>
  );
}
