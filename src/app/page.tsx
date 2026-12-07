import type { Metadata } from "next";
import Image from "next/image";
import Header from "@/components/Header";
import HeroUpload from "@/components/HeroUpload";
import DraggableMascot from "@/components/DraggableMascot";
import FormatStrip from "@/components/FormatStrip";
import HowItWorks, { STEPS } from "@/components/HowItWorks";
import PopularTasks from "@/components/PopularTasks";
import TrustedBy from "@/components/TrustedBy";
import CompareSlider from "@/components/CompareSlider";
import UseCases from "@/components/UseCases";
import FormatGuide from "@/components/FormatGuide";
import MidCta from "@/components/MidCta";
import Testimonials from "@/components/Testimonials";
import MoreTools from "@/components/MoreTools";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import { HOME_FAQ } from "@/lib/homeFaq";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const TITLE = "Compress Images Online Free – PNG, JPEG & WebP Compressor | LiteImg";
const DESCRIPTION =
  "Free online image compressor. Compress PNG, JPEG and WebP, reduce image size to 100KB, resize and convert to WebP in bulk — 100% in your browser, no upload, no sign-up.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "compress image",
    "image compressor",
    "compress images online free",
    "compress jpeg",
    "compress png",
    "compress webp",
    "reduce image size",
    "compress image to 100kb",
    "resize image",
    "convert png to webp",
    "jpg to webp",
    "bulk image compressor",
    "image optimizer",
    "tinypng alternative",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/hero-forest-bg.jpg", width: 1024, height: 576, alt: "LiteImg online image compressor" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/hero-forest-bg.jpg"],
  },
};

const HERO_POINTS = ["100% private — no upload", "Up to 80% smaller", "Bulk 20 images", "Free, no sign-up"];

const FEATURES = [
  {
    no: "01",
    title: "Private by default",
    body: "Everything runs locally in your browser. Your photos never hit our servers.",
  },
  {
    no: "02",
    title: "Web-ready formats",
    body: "Compress PNG and JPEG, or convert automatically to modern WebP.",
  },
  {
    no: "03",
    title: "Batch in one go",
    body: "Optimize up to 20 images at once and download them individually or as a zip.",
  },
];

const STATS = [
  { value: "80%", label: "smaller photos, no visible change" },
  { value: "0", label: "files uploaded to any server" },
  { value: "20", label: "images per batch" },
  { value: "3", label: "formats: PNG, JPEG, WebP" },
];

function flattenAnswer(paragraphs: (string | { text: string })[][]) {
  return paragraphs
    .map((parts) => parts.map((part) => (typeof part === "string" ? part : part.text)).join(""))
    .join(" ");
}

const JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: SITE_URL,
    description: DESCRIPTION,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Any (web browser)",
    browserRequirements: "Requires JavaScript",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    featureList: [
      "Compress JPEG, PNG and WebP images",
      "Convert PNG and JPEG to WebP",
      "Compress image to a target size such as 100KB",
      "Resize images while compressing",
      "Bulk compress up to 20 images and download as ZIP",
      "Runs locally in the browser, no upload",
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How to compress images online",
    step: STEPS.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.title,
      text: step.body,
    })),
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQ.flatMap((category) => category.items).map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: flattenAnswer(item.paragraphs) },
    })),
  },
];

export default function Home() {
  return (
    <main className="flex-1">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }}
      />
      <Header />

      <section id="compress" className="relative isolate overflow-hidden bg-[#0c1710]">
        <div className="absolute inset-0 -z-10" aria-hidden>
          <Image
            src="/hero-forest-bg.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[center_38%] scale-[1.02]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,12,9,0.72)_0%,rgba(7,12,9,0.35)_38%,rgba(7,12,9,0.45)_70%,rgba(7,12,9,0.82)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_0%,rgba(229,50,45,0.28)_0%,rgba(229,50,45,0)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_50%,transparent_55%,rgba(0,0,0,0.45)_100%)]" />
        </div>

        <div className="relative mx-auto flex min-h-[calc(100svh-4.25rem)] max-w-6xl flex-col items-center justify-center overflow-visible px-4 pt-8 pb-14 sm:px-8 sm:pt-9 sm:pb-16">
          <div className="animate-rise mb-6 max-w-4xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[12px] font-bold tracking-[0.14em] text-white/85 uppercase backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-mint-bright" aria-hidden />
              Free online image compressor
            </p>
            <h1 className="mt-3.5 text-[clamp(1.9rem,4.4vw,3rem)] leading-[1.1] font-black text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.35)]">
              Compress Images Online <span className="text-mint-bright">for Free</span>
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-[15px] leading-relaxed text-white/80 sm:text-base">
              Reduce image size of PNG, JPEG and WebP files by up to 80%, compress to 100KB, resize
              and convert to WebP in bulk — right in your browser, without uploading a single file.
            </p>
          </div>

          <div className="relative w-full max-w-[960px] overflow-visible">
            <HeroUpload />
          </div>

          <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] font-semibold text-white/80">
            {HERO_POINTS.map((point) => (
              <li key={point} className="inline-flex items-center gap-1.5">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                  <path
                    d="M3 7.2l2.6 2.6L11 4.4"
                    stroke="var(--mint-bright)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <DraggableMascot
          src="/mascot-prone.webp"
          size={128}
          place="right"
          bounds="viewport"
          ariaLabel="Draggable LiteImg mascot"
          priority
        />
      </section>

      <FormatStrip />

      <HowItWorks />

      <section className="bg-surface px-5 py-20 text-ink sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <p className="eyebrow">Why LiteImg</p>
          <h2 className="section-title mt-3 max-w-4xl text-3xl sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
            Smart PNG, JPEG and WebP Compression for Faster Websites
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
            Tailored for website owners, developers, and designers. Compress in your browser — no
            uploads, no accounts, just lighter pages.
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

          <dl className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-[18px] border border-black/[0.07] bg-black/[0.07] lg:grid-cols-4">
            {STATS.map((stat) => (
              <div key={stat.label} className="bg-white px-6 py-7 text-center">
                <dt className="sr-only">{stat.label}</dt>
                <dd>
                  <span className="brand block text-4xl font-black text-mint">{stat.value}</span>
                  <span className="mt-1.5 block text-sm text-ink-muted">{stat.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <PopularTasks />

      <section id="compare" className="bg-white px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl text-center">
          <p className="eyebrow">Image compression without visible quality loss</p>
          <h2 className="section-title mt-3 text-3xl sm:text-4xl">Can you tell the difference?</h2>
          <p className="mx-auto mt-4 max-w-xl text-ink-muted">
            Move the slider to compare the compressed image with the original. The file size is
            reduced a lot with almost no visible change.
          </p>
          <div className="mt-12">
            <CompareSlider />
          </div>
        </div>
      </section>

      <TrustedBy />
      <UseCases />
      <FormatGuide />
      <MidCta />
      <Testimonials />
      <MoreTools />

      <section id="faq" className="bg-surface px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Faq />
        </div>
      </section>

      <Footer />
    </main>
  );
}
