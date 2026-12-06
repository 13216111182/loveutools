import Image from "next/image";

const COLUMNS = [
  {
    even: true,
    brands: [
      { name: "Northline", src: "/brands/northline.png" },
      { name: "Pixelforge", src: "/brands/pixelforge.png" },
    ],
  },
  {
    even: false,
    brands: [
      { name: "Studio Kite", src: "/brands/studiokite.png" },
      { name: "Cloudnest", src: "/brands/cloudnest.png" },
    ],
  },
  {
    even: true,
    brands: [
      { name: "Arcadia", src: "/brands/arcadia.png" },
      { name: "Leaf & Co", src: "/brands/leafco.png" },
    ],
  },
];

export default function TrustedBy() {
  return (
    <section className="relative overflow-x-clip px-5 pt-10 pb-12 sm:px-8 sm:pb-14 lg:px-12 lg:pt-6 lg:pb-28">
      {/* Soft brand glows like TinyPNG */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-40 bottom-0 bg-[radial-gradient(50%_50%_at_50%_40%,rgba(140,201,56,0.12)_0%,rgba(140,201,56,0)_100%)]"
      />

      <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-10 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        <div className="relative max-w-xl text-center lg:max-w-[26rem] lg:py-16 lg:text-left xl:max-w-[28rem]">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-36 right-0 -left-48 bottom-0 -z-10 bg-[radial-gradient(50%_50%_at_40%_45%,rgba(10,149,231,0.12)_0%,rgba(10,149,231,0)_100%)]"
          />
          <p className="brand text-[clamp(2rem,6vw,3.15rem)] leading-[1.05] font-bold tracking-[-0.04em] text-ink-body">
            Trusted by teams shipping faster pages around the world
          </p>
        </div>

        <div className="relative w-full lg:w-[49%]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -right-40 -bottom-40 top-0 -z-10 bg-[radial-gradient(50%_50%_at_60%_50%,rgba(235,141,17,0.15)_0%,rgba(235,141,17,0)_100%)]"
          />

          <div className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:gap-5">
            {COLUMNS.map((column) => (
              <div
                key={column.brands.map((b) => b.name).join("-")}
                className={`flex flex-1 flex-row justify-center gap-4 sm:gap-5 lg:flex-col ${
                  column.even ? "lg:translate-y-14" : ""
                }`}
              >
                {column.brands.map((brand) => (
                  <div
                    key={brand.name}
                    title={brand.name}
                    className="flex min-h-[5.5rem] min-w-[9rem] flex-1 items-center justify-center rounded-[1.25rem] bg-white px-4 py-5 shadow-[0_5px_15px_rgba(0,0,0,0.15)] transition-shadow duration-300 hover:shadow-[0_8px_22px_rgba(0,0,0,0.18)] sm:min-h-[6.4rem] sm:min-w-[11rem] sm:rounded-[1.5rem] sm:px-5 sm:py-6 lg:min-h-[8.4rem] lg:min-w-0 lg:rounded-[2rem] lg:px-6 lg:py-8"
                  >
                    <Image
                      src={brand.src}
                      alt={`${brand.name} logo`}
                      width={180}
                      height={64}
                      className="h-9 w-auto max-w-[85%] object-contain sm:h-10 lg:h-11"
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
