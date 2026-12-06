import Image from "next/image";

const QUOTES = [
  {
    quote:
      "Page speed matters more every year. Local compression lets us ship lighter assets without sending client photos anywhere.",
    name: "Maya Chen",
    role: "Founder",
    company: "Northline",
    logo: "/brands/northline.png",
    avatar: "/avatars/maya.jpg",
  },
  {
    quote:
      "We run high-resolution product shoots. LiteImg keeps batches quick and the WebP option is perfect for our storefront.",
    name: "Jordan Lee",
    role: "Project Manager",
    company: "Pixelforge",
    logo: "/brands/pixelforge.png",
    avatar: "/avatars/jordan.jpg",
  },
  {
    quote:
      "Infrastructure cost and SEO keep coming up. Dropping image weight in the browser was the simplest win we found.",
    name: "Sam Rivera",
    role: "CTO",
    company: "Cloudnest",
    logo: "/brands/cloudnest.png",
    avatar: "/avatars/sam.jpg",
  },
];

export default function Testimonials() {
  return (
    <section
      id="voices"
      className="relative overflow-hidden px-5 py-16 text-ink sm:px-8 sm:py-20"
      style={{
        backgroundImage: "url(/testimonial-background.svg)",
        backgroundPosition: "50% 50%",
        backgroundRepeat: "no-repeat",
        backgroundSize: "min(1440px, 140%) auto",
      }}
    >
      <div className="relative mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[13px] font-bold tracking-[0.08em] text-sky uppercase">
            Testimonials
          </p>
          <h2 className="brand mt-2 text-[2rem] leading-[1.15] font-bold tracking-[-0.03em] text-ink-body sm:text-[2.5rem] sm:leading-[1.1]">
            What our customers say
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3 md:gap-6">
          {QUOTES.map((item) => (
            <figure
              key={item.name}
              className="flex h-full flex-col justify-between gap-8 rounded-[20px] border border-[#e3e3e3] bg-white p-7 sm:p-8"
            >
              <div>
                <div className="flex h-14 items-center">
                  <Image
                    src={item.logo}
                    alt={`${item.company} logo`}
                    width={220}
                    height={56}
                    className="h-12 w-auto max-w-[200px] object-contain object-left sm:h-14 sm:max-w-[220px]"
                  />
                </div>
                <blockquote className="mt-6 text-[15px] leading-[1.55] text-ink-body">
                  {item.quote}
                </blockquote>
              </div>

              <figcaption className="flex items-center gap-3.5">
                <Image
                  src={item.avatar}
                  alt={item.name}
                  width={50}
                  height={50}
                  className="h-[50px] w-[50px] rounded-md object-cover"
                />
                <span>
                  <p className="text-[15px] text-ink-body">{item.name}</p>
                  <p className="text-[15px] text-ink-body">{item.role}</p>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
