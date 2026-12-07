import type { FaqCategory } from "@/components/Faq";

export const HOME_FAQ: FaqCategory[] = [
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
        q: "How do I compress an image to 100KB or less?",
        paragraphs: [
          [
            { text: "Pick " },
            { text: "Custom → Compress by file size", bold: true },
            { text: ", type a target such as 100, 50 or 20 KB, then drop your photo. LiteImg searches for the best JPG quality that fits under that size." },
          ],
          [
            {
              text: "If the target is very small, also lower the Resolution (for example Max 1280px) so the image keeps looking clean.",
            },
          ],
        ],
      },
      {
        q: "Can I resize images while compressing them?",
        paragraphs: [
          [
            { text: "Yes. Use the " },
            { text: "Resolution", bold: true },
            { text: " option to cap the longest side at 4096, 2560, 1920, 1280 or 800 pixels. Resizing and compression happen in the same pass." },
          ],
        ],
      },
      {
        q: "Can I bulk compress images?",
        paragraphs: [
          [
            { text: "Yes. Drop " },
            { text: "up to 20 images at once", bold: true },
            { text: " and LiteImg compresses them one after another, then lets you download everything as a single ZIP." },
          ],
        ],
      },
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
