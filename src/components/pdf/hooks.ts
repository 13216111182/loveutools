"use client";

import { useEffect, useState } from "react";
import { PasswordRequiredError } from "@/lib/pdf/pdfjs";
import { getPageSizes, renderPagePreview, type PageSize } from "@/lib/pdf/viewerCache";

type SizesState = { file: File | null; sizes: PageSize[]; error: string | null };

export function describeError(error: unknown): string {
  if (error instanceof PasswordRequiredError) {
    return error.incorrect
      ? "That password is not correct."
      : "This PDF is password protected. Unlock it first with the Unlock PDF tool.";
  }
  if (error instanceof Error) {
    if (/encrypted/i.test(error.message)) {
      return "This PDF is encrypted. Unlock it first with the Unlock PDF tool.";
    }
    if (/Invalid PDF|No PDF header|Failed to parse/i.test(error.message)) {
      return "This file doesn't look like a valid PDF. Try Repair PDF.";
    }
    return error.message;
  }
  return "Something went wrong. Please try another file.";
}

export function usePageSizes(file: File | null): { sizes: PageSize[]; loading: boolean; error: string | null } {
  const [state, setState] = useState<SizesState>({ file: null, sizes: [], error: null });

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    getPageSizes(file).then(
      (sizes) => !cancelled && setState({ file, sizes, error: null }),
      (error) => !cancelled && setState({ file, sizes: [], error: describeError(error) }),
    );
    return () => {
      cancelled = true;
    };
  }, [file]);

  if (!file || state.file !== file) return { sizes: [], loading: Boolean(file), error: null };
  return { sizes: state.sizes, loading: false, error: state.error };
}

export function usePagePreview(file: File | null, index: number, widthPx: number): string | null {
  const [state, setState] = useState<{ key: string; url: string } | null>(null);
  const key = file ? `${file.name}:${file.size}:${file.lastModified}:${index}:${widthPx}` : "";

  useEffect(() => {
    if (!file || index < 0) return;
    let cancelled = false;
    renderPagePreview(file, index, widthPx).then(
      (url) => !cancelled && setState({ key, url }),
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [file, index, widthPx, key]);

  return state?.key === key ? state.url : null;
}