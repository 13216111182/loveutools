"use client";

import { useMemo, useState } from "react";
import { HOME_FAQ } from "@/lib/homeFaq";

export type FaqItem = {
  q: string;
  paragraphs: (string | { text: string; bold?: boolean })[][];
};

export type FaqCategory = {
  id: string;
  label: string;
  items: FaqItem[];
};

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

export default function Faq({ categories = HOME_FAQ }: { categories?: FaqCategory[] }) {
  const [activeId, setActiveId] = useState(categories[0].id);
  const [openKey, setOpenKey] = useState(`${categories[0].id}-0`);

  const active = useMemo(
    () => categories.find((category) => category.id === activeId) ?? categories[0],
    [activeId, categories],
  );

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 lg:grid-cols-[268px_minmax(0,1fr)] lg:gap-12">
      <nav aria-label="FAQ Categories" className="lg:pt-1">
        <ul className="flex w-full flex-col gap-1 rounded-md bg-mint-soft p-1 sm:flex-row sm:flex-wrap lg:w-auto lg:flex-col">
          {categories.map((category) => {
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
