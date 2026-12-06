import imageCompression from "browser-image-compression";

export const MAX_FILES = 20;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export type CompressMode = "size" | "clarity" | "custom";
export type CustomStrategy = "quality" | "targetSize";
export type OutputFormat = "original" | "png" | "jpeg" | "webp";
export type ResolutionOption = "original" | "4096" | "2560" | "1920" | "1280" | "800";

export type CompressOptions = {
  mode: CompressMode;
  /** 0.4 – 0.95, used when mode is custom + quality strategy */
  quality: number;
  /** used when mode is custom + targetSize strategy */
  targetSizeKB: number;
  customStrategy: CustomStrategy;
  resolution: ResolutionOption;
  outputFormat: OutputFormat;
  onProgress?: (progress: number) => void;
};

export type CompressResult = {
  id: string;
  originalFile: File;
  originalSize: number;
  compressedFile: File;
  compressedSize: number;
  previewUrl: string;
  savedRatio: number;
};

const ACCEPTED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

const MODE_PRESETS: Record<
  Exclude<CompressMode, "custom">,
  { quality: number; sizeFactor: number; maxEdge: number }
> = {
  size: { quality: 0.62, sizeFactor: 0.45, maxEdge: 2560 },
  clarity: { quality: 0.88, sizeFactor: 0.85, maxEdge: 4096 },
};

export const RESOLUTION_OPTIONS: { id: ResolutionOption; label: string }[] = [
  { id: "original", label: "Keep original" },
  { id: "4096", label: "Max 4096px" },
  { id: "2560", label: "Max 2560px" },
  { id: "1920", label: "Max 1920px" },
  { id: "1280", label: "Max 1280px" },
  { id: "800", label: "Max 800px" },
];

export function isAcceptedImage(file: File): boolean {
  if (ACCEPTED_TYPES.has(file.type)) return true;
  const lower = file.name.toLowerCase();
  return (
    lower.endsWith(".png") ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".webp")
  );
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function renameExtension(name: string, ext: string): string {
  const base = name.replace(/\.[^.]+$/, "");
  return `${base}.${ext}`;
}

function detectExt(file: File): string {
  const fromName = file.name.split(".").pop()?.toLowerCase();
  if (fromName === "jpg" || fromName === "jpeg") return "jpg";
  if (fromName === "png" || fromName === "webp") return fromName;
  if (file.type.includes("png")) return "png";
  if (file.type.includes("webp")) return "webp";
  return "jpg";
}

function resolveOutput(
  file: File,
  outputFormat: OutputFormat,
): { mime: string; ext: string; converting: boolean } {
  if (outputFormat === "png") return { mime: "image/png", ext: "png", converting: true };
  if (outputFormat === "jpeg") return { mime: "image/jpeg", ext: "jpg", converting: true };
  if (outputFormat === "webp") return { mime: "image/webp", ext: "webp", converting: true };

  const ext = detectExt(file);
  const mime =
    ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return { mime, ext, converting: false };
}

function resolveMaxEdge(
  mode: CompressMode,
  resolution: ResolutionOption,
  quality: number,
): number {
  if (mode === "custom") {
    if (resolution === "original") return 8192;
    return Number(resolution);
  }
  if (mode === "clarity") return MODE_PRESETS.clarity.maxEdge;
  if (quality >= 0.8) return 4096;
  return MODE_PRESETS.size.maxEdge;
}

type ResolvedPreset = {
  quality: number;
  maxEdge: number;
  maxSizeMB?: number;
  sizeFactor?: number;
  forceMaxSize: boolean;
};

function resolvePreset(options: CompressOptions): ResolvedPreset {
  if (options.mode !== "custom") {
    return { ...MODE_PRESETS[options.mode], forceMaxSize: false };
  }

  const maxEdge = resolveMaxEdge(options.mode, options.resolution, options.quality);

  if (options.customStrategy === "targetSize") {
    return {
      quality: 0.85,
      maxSizeMB: Math.max(0.02, options.targetSizeKB / 1024),
      maxEdge,
      forceMaxSize: true,
    };
  }

  const quality = Math.min(0.95, Math.max(0.4, options.quality));
  return {
    quality,
    sizeFactor: 0.35 + quality * 0.55,
    maxEdge,
    forceMaxSize: false,
  };
}

export async function compressImage(
  file: File,
  options: CompressOptions,
): Promise<CompressResult> {
  const forcedJpeg =
    options.mode === "custom" && options.customStrategy === "targetSize";
  const outputFormat: OutputFormat = forcedJpeg ? "jpeg" : options.outputFormat;
  const { mime, ext, converting } = resolveOutput(file, outputFormat);
  const preset = resolvePreset(options);

  const maxSizeMB = preset.forceMaxSize
    ? (preset.maxSizeMB ?? 0.12)
    : Math.max(
        0.12,
        (file.size / (1024 * 1024)) * (preset.sizeFactor ?? 0.6),
      );

  const compressedBlob = await imageCompression(file, {
    maxSizeMB,
    maxWidthOrHeight: preset.maxEdge,
    useWebWorker: true,
    initialQuality: preset.quality,
    fileType: mime,
    onProgress: options.onProgress,
  });

  let output: Blob | File = compressedBlob;
  // Prefer the smaller result when staying in the same format (skip for hard size targets).
  if (!preset.forceMaxSize && compressedBlob.size >= file.size && !converting) {
    output = file;
  }

  const outName = converting || forcedJpeg ? renameExtension(file.name, ext) : file.name;
  const compressedFile =
    output instanceof File && output === file
      ? file
      : new File([output], outName, {
          type: converting || forcedJpeg ? mime : file.type || mime,
          lastModified: Date.now(),
        });

  const previewUrl = URL.createObjectURL(compressedFile);
  const savedRatio =
    file.size === 0
      ? 0
      : Math.max(0, (1 - compressedFile.size / file.size) * 100);

  return {
    id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    originalFile: file,
    originalSize: file.size,
    compressedFile,
    compressedSize: compressedFile.size,
    previewUrl,
    savedRatio,
  };
}
