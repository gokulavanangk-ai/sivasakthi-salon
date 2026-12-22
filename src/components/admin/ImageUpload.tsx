"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { uploadImage, type UploadKind } from "@/lib/upload-client";
export const adminField =
  "mt-1.5 w-full rounded-md border border-background/25 bg-ink px-3 py-2 text-sm focus-visible:outline-accent";
export const adminButton =
  "rounded-lg border border-background/25 px-3 py-2 text-sm hover:border-accent focus-visible:outline-accent disabled:opacity-40 disabled:cursor-not-allowed";
export function ImageUpload({
  kind,
  label,
  multiple = false,
  onUploaded,
  onBusy,
  onMessage,
  disabled,
}: {
  kind: UploadKind;
  label: string;
  multiple?: boolean;
  disabled?: boolean;
  onUploaded: (url: string) => void;
  onBusy: (busy: boolean) => void;
  onMessage: (message: string, error?: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failure, setFailure] = useState("");
  const [preview, setPreview] = useState("");
  const retryFiles = useRef<File[]>([]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  async function run(files: File[]) {
    if (!files.length || busy) return;
    retryFiles.current = [...files];
    setBusy(true);
    onBusy(true);
    setFailure("");
    try {
      for (const file of files) {
        setPreview(URL.createObjectURL(file));
        const result = await uploadImage(file, kind, setProgress);
        onUploaded(result.url);
        retryFiles.current.shift();
        onMessage(`${file.name} uploaded. Save & Publish to make it live.`);
      }
      setPreview("");
    } catch (error) {
      const message = (error as Error).message;
      setFailure(message);
      onMessage(message, true);
    } finally {
      setBusy(false);
      onBusy(false);
    }
  }
  return (
    <div className="space-y-3">
      <label className="block text-sm">
        {label}
        <input
          className="mt-3 block w-full max-w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-accent file:px-4 file:py-2 file:text-ink"
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.avif"
          multiple={multiple}
          disabled={disabled || busy}
          onChange={(event) => {
            const files = Array.from(event.target.files || []);
            event.target.value = "";
            void run(files);
          }}
        />
      </label>
      <p className="text-xs text-background/60">
        JPG, PNG, WEBP, AVIF. Maximum {kind === "hero" ? 8 : 5} MB per image.
      </p>
      {preview ? (
        <div className="relative aspect-video max-w-xs overflow-hidden rounded-lg">
          <Image
            src={preview}
            alt="Selected file preview before publishing"
            fill
            unoptimized
            className="object-contain"
          />
        </div>
      ) : null}
      {busy ? (
        <div role="status" className="space-y-1">
          <progress
            value={progress}
            max={100}
            className="w-full accent-[#C8914A]"
          />
          <p className="text-xs text-accent">
            {progress}%{" "}
            {progress >= 95
              ? "Validating and optimizing image..."
              : "Uploading..."}
          </p>
        </div>
      ) : null}
      {failure ? (
        <div role="alert" className="space-y-2">
          <p className="text-sm text-[#E7A08A]">{failure}</p>
          <button
            type="button"
            disabled={busy || disabled}
            className={adminButton}
            onClick={() => void run([...retryFiles.current])}
          >
            Retry upload
          </button>
        </div>
      ) : null}
    </div>
  );
}
export function MediaPreview({
  src,
  alt,
  label,
}: {
  src: string;
  alt: string;
  label?: string;
}) {
  return (
    <figure className="space-y-2">
      {label ? (
        <figcaption className="text-xs uppercase tracking-widest text-background/60">
          {label}
        </figcaption>
      ) : null}
      <div className="relative aspect-[16/10] max-h-52 overflow-hidden rounded-lg border border-background/10 bg-background/5">
        {src ? (
          <Image
            src={src}
            alt={alt || "Image preview"}
            fill
            sizes="(max-width: 768px) 100vw, 500px"
            className="object-cover"
          />
        ) : (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-background/50">
            No card image
          </p>
        )}
      </div>
    </figure>
  );
}
