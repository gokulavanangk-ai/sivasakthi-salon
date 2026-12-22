"use client";
import { upload } from "@vercel/blob/client";
export type UploadKind = "hero" | "gallery" | "service" | "style";
export async function apiRequest<T>(
  url: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(url, { ...options, cache: "no-store" });
  const body = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      `${body.code ? `[${body.code}] ` : ""}${body.error || "The request failed. Please retry."}`,
    );
  return body as T;
}
export async function uploadImage(
  file: File,
  kind: UploadKind,
  progress: (value: number) => void,
) {
  if (
    !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(
      file.type,
    ) ||
    !/\.(jpe?g|png|webp|avif)$/i.test(file.name)
  )
    throw new Error(
      "Choose JPG, JPEG, PNG, WEBP or AVIF. SVG is not supported.",
    );
  const limit = (kind === "hero" ? 8 : 5) * 1024 * 1024;
  if (file.size <= 0 || file.size > limit)
    throw new Error(`Choose an image up to ${kind === "hero" ? 8 : 5} MB.`);
  progress(0);
  const ticket = await apiRequest<{ id: string; pathname: string }>(
    "/api/admin/media/start",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        name: file.name,
        mime: file.type,
        size: file.size,
      }),
    },
  );
  await upload(ticket.pathname, file, {
    access: "private",
    contentType: file.type,
    handleUploadUrl: "/api/admin/media/upload",
    onUploadProgress: (event) => progress(Math.round(event.percentage * 0.9)),
  });
  progress(95);
  const result = await apiRequest<{
    id: string;
    url: string;
    width: number;
    height: number;
  }>("/api/admin/media/finalize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: ticket.id }),
  });
  progress(100);
  return result;
}
