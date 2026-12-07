import Image from "next/image";
import Link from "next/link";
import DraggableMascot from "@/components/DraggableMascot";
import Faq from "@/components/Faq";
import { PdfFooter, PdfHeader } from "@/components/pdf/PdfChrome";
import PdfStudio from "@/components/pdf/PdfStudio";
import { PDF_FAQ } from "@/components/pdf/pdfFaq";

const STRIP = [
  { name: "Organize", note: "Merge · Split · Sort" },
  { name: "Optimize", note: "Compress · Repair · OCR" },
  { name: "Convert", note: "Word · Excel · JPG" },
  { name: "Secure", note: "Protect · Sign · Redact" },
];

const FEATURES = [
  {
    no: "01",
    title: "Private by design",
    body: "Your PDFs are processed on your own device. Nothing is uploaded, stored or shared — ideal for contracts and IDs.",
  },
  {
    no: "02",
    title: "29 tools, zero cost",
    body: "Merge, convert, compress, edit, sign and more. No account, no watermark, no daily limits.",
  },
  {
    no: "03",
    title: "Works everywhere",
    body: "Runs in any modern browser on Windows, macOS, Linux, iPhone and Android. Nothing to install.",
  },
];

const STEPS = [
  { no: "1", title: "Pick a tool", body: "Choose from organizing, converting, editing and security tools." },
  { no: "2", title: "Drop your files", body: "Drag files in or pick them from your device — they stay local." },
  { no: "3", title: "Download", body: "Adjust the options, hit the button and download the result instantly." },
];

export default function PdfHome() {
  return (
    <main className="flex-1">
      <PdfHeader />

      <section id="tools" className="relative min-h-[min(70svh,680px)] scroll-mt-[4.25rem]">
        <div className="absolute inset-0 overflow-hidden" aria-hidden>
          <Image
            src="/hero-forest-bg.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[center_38%] scale-[1.02]"
          />
        </div>

        <div className="relative z-10 mx-auto flex max-w-6xl items-start justify-center px-4 pt-6 pb-14 sm:px-8 sm:pt-8 sm:pb-20">
          <div className="relative w-full max-w-[1040px]">
            <PdfStudio />
          </div>
        </div>

        <DraggableMascot
          src="/mascot-prone.webp"
          size={128}
          place="right"
          bounds="viewport"
          ariaLabel="Draggable LitePDF mascot"
          priority
        />
      </section>

      <section className="relative overflow-hidden border-y border-black/[0.06] bg-surface px-5 py-11 sm:px-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(229,50,45,0.35),transparent)]" />
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-7 lg:flex-row lg:justify-between">
          <p className="max-w-sm text-center text-sm leading-relaxed font-medium text-ink-muted lg:text-left">
            One place for every PDF task — no uploads, no installs, no sign-up.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {STRIP.map((item) => (
              <div
                key={item.name}
                className="inline-flex items-center gap-2.5 rounded-md border border-black/[0.07] bg-white px-3.5 py-2 shadow-[0_1px_2px_rgba(18,20,29,0.04)]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-mint-soft text-[10px] font-extrabold tracking-wide text-mint-dark">
                  {item.name.slice(0, 1)}
                </span>
                <span className="brand text-sm font-extrabold tracking-wide text-ink">{item.name}</span>
                <span className="text-xs font-medium text-ink-muted">{item.note}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="why" className="bg-white px-5 py-20 text-ink sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <p className="eyebrow">Why LitePDF</p>
          <h2 className="section-title mt-3 max-w-4xl text-3xl sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
            The PDF toolkit that never sees your documents
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
            Built for people who handle invoices, contracts, reports and scans every day. Fast, free and private
            because everything happens in your browser.
          </p>

          <div className="mt-14 grid gap-10 md:grid-cols-3 md:gap-12">
            {FEATURES.map((feature) => (
              <article key={feature.title} className="feature-item">
                <p className="text-xs font-extrabold tracking-[0.18em] text-mint">{feature.no}</p>
                <h3 className="brand mt-3 text-xl font-extrabold text-ink">{feature.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{feature.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-surface px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl text-center">
          <p className="eyebrow">How it works</p>
          <h2 className="section-title mt-3 text-3xl sm:text-4xl">Three steps, a few seconds</h2>
          <div className="mt-12 grid gap-6 text-left md:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.no} className="rounded-[20px] bg-white p-7 shadow-[var(--shadow-soft)]">
                <span className="brand flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-lg font-black text-white">
                  {step.no}
                </span>
                <h3 className="brand mt-4 text-xl font-extrabold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-5 py-14 sm:px-8 sm:py-16">
        <div className="relative mx-auto max-w-6xl">
          <div className="relative overflow-visible rounded-[20px] bg-[linear-gradient(128deg,var(--sky)_0%,var(--sky-2)_100%)] px-8 py-12 shadow-[0_8px_8px_-4px_rgba(18,20,29,0.03),0_20px_24px_-4px_rgba(18,20,29,0.08)] sm:px-12 sm:py-14 lg:min-h-[320px] lg:px-14 lg:py-[50px]">
            <div className="relative z-[1] flex max-w-[16rem] flex-col pb-16 sm:max-w-[26rem] sm:pb-4 lg:max-w-[30rem]">
              <h2 className="brand text-[1.7rem] leading-[1.15] font-semibold tracking-[-0.02em] text-white sm:text-[2.35rem] lg:text-[2.5rem] lg:leading-[1.12]">
                Work on PDFs without giving them away
              </h2>
              <p className="mt-5 text-[1.05rem] leading-[1.35] text-white/95 sm:mt-6 sm:text-[1.3rem]">
                Sign, redact and protect sensitive documents knowing they never leave your device.
              </p>
              <Link
                href="/pdf"
                className="mt-6 inline-flex w-fit items-center rounded-2xl bg-white px-5 py-2.5 text-sm font-bold text-mint-dark shadow-lg transition hover:bg-mint-soft"
              >
                Browse all PDF tools
              </Link>
            </div>
            <Image
              src="/mascot-rascal.png"
              alt=""
              width={420}
              height={574}
              className="pointer-events-none absolute right-[-12px] bottom-0 z-[2] h-auto w-[160px] select-none sm:right-[-18px] sm:w-[220px] lg:right-[-28px] lg:w-[290px]"
            />
          </div>
        </div>
      </section>

      <section id="faq" className="bg-surface px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Faq categories={PDF_FAQ} />
        </div>
      </section>

      <PdfFooter />
    </main>
  );
}
