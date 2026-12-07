const CASES = [
  {
    title: "Website owners & SEO",
    body: "Lighter images improve page speed, LCP and Core Web Vitals — signals that help your pages rank higher in Google.",
  },
  {
    title: "E-commerce sellers",
    body: "Optimize product photos for Shopify, WooCommerce, Amazon or Etsy so listings load fast on mobile.",
  },
  {
    title: "Bloggers & WordPress",
    body: "Compress featured images and screenshots before upload to save hosting space and keep posts snappy.",
  },
  {
    title: "Developers & designers",
    body: "Ship WebP assets, trim UI graphics and strip metadata before images land in your repo or CDN.",
  },
  {
    title: "Email & social media",
    body: "Fit under attachment limits and upload faster to Instagram, X, LinkedIn and messaging apps.",
  },
  {
    title: "Forms & online applications",
    body: "Need a photo under 100 KB or 50 KB for a visa, exam or job portal? Set a target size and you're done.",
  },
];

export default function UseCases() {
  return (
    <section className="bg-surface px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Who uses LiteImg</p>
          <h2 className="section-title mt-3 text-3xl sm:text-4xl">
            Image optimization for every workflow
          </h2>
        </div>

        <div className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {CASES.map((item, index) => (
            <article key={item.title} className="feature-item">
              <p className="text-xs font-extrabold tracking-[0.18em] text-mint">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="brand mt-3 text-xl font-extrabold text-ink">{item.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{item.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
