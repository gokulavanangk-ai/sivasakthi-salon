import sharp from "sharp";
import { ApiError } from "./api-error";
export const imageLimits = {
  hero: 8 * 1024 * 1024,
  gallery: 5 * 1024 * 1024,
  service: 5 * 1024 * 1024,
  style: 5 * 1024 * 1024,
} as const;
export type ImageKind = keyof typeof imageLimits;
export const allowedMimes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];
export function validateUploadRequest(input: {
  kind: string;
  name: string;
  mime: string;
  size: number;
}) {
  if (!(input.kind in imageLimits) || !Object.hasOwn(imageLimits, input.kind))
    throw new ApiError(400, "Choose a valid image category.");
  const kind = input.kind as ImageKind;
  if (
    !allowedMimes.includes(input.mime) ||
    !/\.(jpe?g|png|webp|avif)$/i.test(input.name)
  )
    throw new ApiError(
      400,
      "Choose JPG, JPEG, PNG, WEBP or AVIF. SVG is not supported.",
    );
  if (
    !Number.isInteger(input.size) ||
    input.size <= 0 ||
    input.size > imageLimits[kind]
  )
    throw new ApiError(
      413,
      `Use an image up to ${kind === "hero" ? 8 : 5} MB.`,
    );
  return kind;
}
export async function optimiseImage(
  bytes: Buffer,
  kind: ImageKind,
  claimedMime: string,
) {
  if (bytes.length === 0 || bytes.length > imageLimits[kind])
    throw new ApiError(
      413,
      `Use an image up to ${kind === "hero" ? 8 : 5} MB.`,
    );
  try {
    const processor = sharp(bytes, {
      limitInputPixels: 40000000,
      animated: false,
      failOn: "warning",
    });
    const metadata = await processor.metadata();
    const formats: Record<string, string> = {
      jpeg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
      heif: "image/avif",
      avif: "image/avif",
    };
    if (
      !metadata.format ||
      formats[metadata.format] !== claimedMime ||
      !metadata.width ||
      !metadata.height ||
      (metadata.pages ?? 1) > 1 ||
      (metadata.format === "heif" && metadata.compression !== "av1")
    )
      throw new Error("Invalid format");
    return await processor
      .rotate()
      .resize({
        width: kind === "hero" ? 2560 : 1800,
        height: 2560,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 85 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new ApiError(
      400,
      "This file is not a valid supported still image. Export it as JPG, PNG, WEBP or AVIF and retry.",
    );
  }
}
