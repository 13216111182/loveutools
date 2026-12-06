import Image from "next/image";

export default function MidCta() {
  return (
    <section className="bg-white px-5 py-14 sm:px-8 sm:py-16">
      <div className="relative mx-auto max-w-6xl">
        <div className="relative overflow-visible rounded-[20px] bg-[linear-gradient(128deg,var(--sky)_0%,var(--sky-2)_100%)] px-8 py-12 shadow-[0_8px_8px_-4px_rgba(18,20,29,0.03),0_20px_24px_-4px_rgba(18,20,29,0.08)] sm:px-12 sm:py-14 lg:min-h-[360px] lg:px-14 lg:py-[50px]">
          <div className="relative z-[1] flex max-w-[16rem] flex-col pb-16 sm:max-w-[26rem] sm:pb-4 lg:max-w-[28rem]">
            <h2 className="brand text-[1.7rem] leading-[1.15] font-semibold tracking-[-0.02em] text-white sm:text-[2.35rem] lg:text-[2.5rem] lg:leading-[1.12]">
              Speed up your website with lighter images
            </h2>
            <p className="mt-5 text-[1.05rem] leading-[1.35] font-normal text-white/95 sm:mt-6 sm:text-[1.35rem] sm:leading-[1.3] lg:text-[1.5rem]">
              Smaller files mean snappier loads, happier visitors, and better Core
              Web Vitals — without a visible quality tradeoff.
            </p>
          </div>

          {/* Spacer so the overlapping mascot has room on desktop */}
          <div className="pointer-events-none hidden h-[1px] w-[min(42%,280px)] lg:block" aria-hidden />

          <Image
            src="/mascot-rascal.png"
            alt=""
            width={420}
            height={574}
            className="pointer-events-none absolute right-[-12px] bottom-0 z-[2] h-auto w-[160px] select-none sm:right-[-18px] sm:w-[240px] lg:right-[-28px] lg:w-[320px]"
            priority={false}
          />
        </div>
      </div>
    </section>
  );
}
