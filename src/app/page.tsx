import Image from "next/image";
import Header from "@/components/Header";
import HeroUpload from "@/components/HeroUpload";
import DraggableMascot from "@/components/DraggableMascot";
import FormatStrip from "@/components/FormatStrip";
import TrustedBy from "@/components/TrustedBy";
import CompareSlider from "@/components/CompareSlider";
import MidCta from "@/components/MidCta";
import Testimonials from "@/components/Testimonials";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";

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

export default function Home() {
  return (
    <main className="flex-1">
      <Header />

      <section id="compress" className="relative min-h-[min(64svh,600px)]">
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

        <div className="relative z-10 mx-auto flex min-h-[min(64svh,600px)] max-w-6xl items-start justify-center overflow-visible px-4 pt-6 pb-12 sm:px-8 sm:pt-8 sm:pb-16">
          <div className="relative w-full max-w-[960px] overflow-visible">
            <HeroUpload />
          </div>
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

      <section className="bg-white px-5 py-20 text-ink sm:px-8 sm:py-24">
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
        </div>
      </section>

      <TrustedBy />

      <section id="how" className="bg-surface px-5 py-20 sm:px-8 sm:py-24">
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

      <MidCta />
      <Testimonials />

      <section id="faq" className="bg-surface px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Faq />
        </div>
      </section>

      <Footer />
    </main>
  );
}
