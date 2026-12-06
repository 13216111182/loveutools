"use client";

import { useMemo, useState } from "react";

type FaqItem = {
  q: string;
  paragraphs: (string | { text: string; bold?: boolean })[][];
};

type FaqCategory = {
  id: string;
  label: string;
  items: FaqItem[];
};

const CATEGORIES: FaqCategory[] = [
  {
    id: "general",
    label: "General",
    items: [
      {
        q: "Why should I compress my images for my website?",
        paragraphs: [
          [{ text: "Optimizing your images with LiteImg brings several benefits to your website." }],
          [
            { text: "LiteImg reduces file sizes without sacrificing quality, leading to " },
            { text: "faster page loads", bold: true },
            { text: ". This optimization is essential for keeping user attention and ensuring an enjoyable user experience. Additionally, it " },
            { text: "minimizes bandwidth usage", bold: true },
            { text: ", making your website more efficient and cost-effective." },
          ],
          [
            { text: "Image compression also plays a role in SEO, as efficiently compressed images contribute to faster page speeds and " },
            { text: "improve your website's search engine ranking", bold: true },
            { text: "." },
          ],
        ],
      },
      {
        q: "Does LiteImg support WebP images?",
        paragraphs: [
          [
            { text: "Yes, LiteImg " },
            { text: "supports WebP", bold: true },
            { text: " images. You can compress WebP files directly, or choose WebP under Output format to convert PNG/JPEG while compressing." },
          ],
          [
            {
              text: "WebP is supported by every major browser and usually lands smaller than classic formats while staying sharp enough for the web.",
            },
          ],
        ],
      },
      {
        q: "What does LiteImg do?",
        paragraphs: [
          [
            {
              text: "LiteImg uses smart lossy compression techniques to reduce the file size of your PNG, JPEG, and WebP files. By carefully reducing redundant detail, fewer bytes are required to store the data. The effect is nearly invisible, but it makes a very large difference in file size.",
            },
          ],
        ],
      },
      {
        q: "What file formats does LiteImg support?",
        paragraphs: [
          [
            { text: "Currently, LiteImg supports " },
            { text: "PNG, JPEG (JPG), and WebP", bold: true },
            { text: ". You can compress up to 20 images per batch, with a maximum of 5 MB per file." },
          ],
        ],
      },
      {
        q: "Are my images uploaded to a server?",
        paragraphs: [
          [
            { text: "No. Compression runs entirely in your browser. Files stay on your device — " },
            { text: "nothing is stored on LiteImg servers", bold: true },
            { text: ", and you do not need an account." },
          ],
        ],
      },
      {
        q: "Is LiteImg free to use?",
        paragraphs: [
          [
            {
              text: "Yes. Drag and drop up to 20 images at once, each up to 5 MB. There is no login wall, no subscription gate, and no server upload required.",
            },
          ],
        ],
      },
    ],
  },
  {
    id: "how",
    label: "How does it work?",
    items: [
      {
        q: "What is lossy compression?",
        paragraphs: [
          [
            {
              text: "Lossy compression is a method that reduces file sizes by removing certain data from the original file, often resulting in a loss of quality.",
            },
          ],
          [
            {
              text: "However, with LiteImg’s intelligent browser-side encoding, we can achieve large savings without visible quality loss — big savings, almost no visible change.",
            },
          ],
        ],
      },
      {
        q: "How does LiteImg optimize images without losing quality?",
        paragraphs: [
          [
            {
              text: "Each image is analyzed in the browser. Colors, textures, and detail levels guide how aggressively the encoder can shrink the file. Unnecessary metadata is stripped so you keep what visitors see.",
            },
          ],
        ],
      },
      {
        q: "How does PNG image compression work?",
        paragraphs: [
          [
            {
              text: "PNG files are re-encoded with smarter color handling and cleaned metadata while preserving transparency. That keeps logos, UI assets, and graphics crisp for the web with a much smaller footprint.",
            },
          ],
        ],
      },
      {
        q: "How does JPEG image compression work?",
        paragraphs: [
          [
            {
              text: "JPEG photos are re-encoded with settings tuned for screens. Texture and color complexity guide the quality target so artifacts stay subtle while the file becomes markedly lighter.",
            },
          ],
        ],
      },
      {
        q: "How does LiteImg manage metadata?",
        paragraphs: [
          [
            {
              text: "LiteImg removes unnecessary metadata from images to reduce file size. Camera EXIF, location tags, and editor junk usually do not help website visitors.",
            },
          ],
          [
            {
              text: "If you need to keep specific metadata for archival workflows, keep a separate original copy.",
            },
          ],
        ],
      },
      {
        q: "Are the optimized images supported everywhere?",
        paragraphs: [
          [
            {
              text: "Yes for modern browsers and devices. PNG and JPEG work universally. WebP is supported by all major current browsers. Keep JPEG/PNG for maximum compatibility, or convert to WebP for smaller files.",
            },
          ],
        ],
      },
    ],
  },
  {
    id: "compressor",
    label: "Web compressor",
    items: [
      {
        q: "How can I reduce file size with the online tool?",
        paragraphs: [
          [
            {
              text: "Choose a compress mode and output format, then drag and drop your pictures onto the web interface. LiteImg compresses them locally in your browser for optimal results.",
            },
          ],
        ],
      },
      {
        q: "Should I convert my web images to WebP?",
        paragraphs: [
          [
            {
              text: "Often yes. WebP typically beats PNG and JPEG on size at similar visual quality. Pick WebP in Output format when your audience is on modern browsers.",
            },
          ],
          [
            {
              text: "Keep the original format, or choose PNG/JPEG, when you need broader archival compatibility.",
            },
          ],
        ],
      },
      {
        q: "How can I convert images to other formats?",
        paragraphs: [
          [
            {
              text: "Use the Output format options above the dropzone: Keep format, PNG, JPEG, or WebP. Conversion and compression happen together in one pass.",
            },
          ],
        ],
      },
      {
        q: "Can I download multiple results at once?",
        paragraphs: [
          [
            {
              text: "Yes. After compression you can download images individually or grab everything as a ZIP so batch workflows stay fast.",
            },
          ],
        ],
      },
      {
        q: "Will quality look worse?",
        paragraphs: [
          [
            {
              text: "LiteImg uses smart lossy optimization tuned for web use. Most people cannot tell the difference at a glance, while file sizes often drop by a large percentage. Use Clarity first or Custom quality when you want to preserve more detail.",
            },
          ],
        ],
      },
    ],
  },
];

function SquareIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden
      className="h-[15px] w-[19px] shrink-0"
      viewBox="0 0 448 512"
      fill="currentColor"
    >
      {open ? (
        <path d="M64 32C28.7 32 0 60.7 0 96L0 416c0 35.3 28.7 64 64 64l320 0c35.3 0 64-28.7 64-64l0-320c0-35.3-28.7-64-64-64L64 32zm72 200l176 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-176 0c-13.3 0-24-10.7-24-24s10.7-24 24-24z" />
      ) : (
        <path d="M64 32C28.7 32 0 60.7 0 96L0 416c0 35.3 28.7 64 64 64l320 0c35.3 0 64-28.7 64-64l0-320c0-35.3-28.7-64-64-64L64 32zM200 344l0-64-64 0c-13.3 0-24-10.7-24-24s10.7-24 24-24l64 0 0-64c0-13.3 10.7-24 24-24s24 10.7 24 24l0 64 64 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-64 0 0 64c0 13.3-10.7 24-24 24s-24-10.7-24-24z" />
      )}
    </svg>
  );
}

function renderParagraph(
  parts: (string | { text: string; bold?: boolean })[],
  key: string,
) {
  return (
    <p key={key} className="mb-3.5 text-[15px] leading-6 text-[#32363f] last:mb-0">
      {parts.map((part, index) => {
        const text = typeof part === "string" ? part : part.text;
        const bold = typeof part === "object" && part.bold;
        return bold ? (
          <strong key={index} className="font-bold text-[#32363f]">
            {text}
          </strong>
        ) : (
          <span key={index}>{text}</span>
        );
      })}
    </p>
  );
}

export default function Faq() {
  const [activeId, setActiveId] = useState(CATEGORIES[0].id);
  const [openKey, setOpenKey] = useState(`${CATEGORIES[0].id}-0`);

  const active = useMemo(
    () => CATEGORIES.find((category) => category.id === activeId) ?? CATEGORIES[0],
    [activeId],
  );

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 lg:grid-cols-[268px_minmax(0,1fr)] lg:gap-12">
      <nav aria-label="FAQ Categories" className="lg:pt-1">
        <ul className="flex w-full flex-col gap-1 rounded-md bg-mint-soft p-1 sm:flex-row sm:flex-wrap lg:w-auto lg:flex-col">
          {CATEGORIES.map((category) => {
            const activeTab = category.id === activeId;
            return (
              <li key={category.id} className="min-w-0 sm:flex-1 lg:flex-none">
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(category.id);
                    setOpenKey(`${category.id}-0`);
                  }}
                  className={`w-full cursor-pointer rounded-md px-3 py-[7px] text-left text-[15px] font-bold transition sm:px-4 sm:text-lg ${
                    activeTab
                      ? "bg-mint text-white"
                      : "bg-transparent text-[#32363f] hover:bg-white/70 hover:text-ink"
                  }`}
                >
                  {category.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div>
        <h2 className="mb-4 text-[28px] leading-tight font-extrabold text-[#32363f]">
          {active.label}
        </h2>

        <dl>
          {active.items.map((item, index) => {
            const key = `${active.id}-${index}`;
            const open = openKey === key;
            return (
              <div key={key} className="border-b border-[#c5cad1]">
                <dt>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`${key}-dd`}
                    onClick={() => setOpenKey(open ? "" : key)}
                    className="group flex w-full cursor-pointer items-start justify-between gap-4 py-3.5 text-left transition"
                  >
                    <h3 className="m-0 pr-6 text-[20px] leading-6 font-bold text-[#32363f] transition group-hover:text-ink">
                      {item.q}
                    </h3>
                    <span className="mt-0.5 rounded-sm text-[#32363f] transition group-hover:text-mint-dark">
                      <SquareIcon open={open} />
                    </span>
                  </button>
                </dt>
                <dd id={`${key}-dd`} hidden={!open} className="m-0">
                  {open && (
                    <div className="answer pb-4 pr-8">
                      {item.paragraphs.map((paragraph, pIndex) =>
                        renderParagraph(paragraph, `${key}-p-${pIndex}`),
                      )}
                    </div>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </div>
  );
}
