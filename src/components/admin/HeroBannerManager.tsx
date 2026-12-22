"use client";
import Image from "next/image";
import {
  defaultHeroBanner,
  overlayOpacity,
  type HeroBanner,
} from "@/data/hero";
import {
  adminButton,
  adminField,
  ImageUpload,
  MediaPreview,
} from "./ImageUpload";
export function HeroBannerManager({
  value,
  published,
  onChange,
  onBusy,
  onMessage,
  disabled,
}: {
  value: HeroBanner;
  published: HeroBanner;
  onChange: (value: HeroBanner) => void;
  onBusy: (busy: boolean) => void;
  onMessage: (message: string, error?: boolean) => void;
  disabled: boolean;
}) {
  function update(next: Partial<HeroBanner>) {
    onChange({ ...value, ...next });
  }
  return (
    <section className="space-y-5" aria-label="Hero media settings">
      <h2 className="font-display text-2xl">Hero Banner</h2>
      <MediaPreview
        src={published.desktopImageUrl || defaultHeroBanner.desktopImageUrl}
        alt={published.altText}
        label="Current published desktop image"
      />
      <MediaPreview
        src={
          published.mobileImageUrl ||
          published.desktopImageUrl ||
          defaultHeroBanner.desktopImageUrl
        }
        alt={published.altText}
        label="Current published mobile image"
      />
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        {(["desktop", "mobile"] as const).map((device) => (
          <figure
            key={device}
            className="rounded-xl border border-background/15 p-4"
          >
            <figcaption className="text-xs uppercase tracking-widest text-accent mb-4">
              {device} draft crop
            </figcaption>
            <div
              className={`relative overflow-hidden rounded-lg ${device === "desktop" ? "aspect-video" : "aspect-[9/16] max-w-[140px] mx-auto"}`}
            >
              <Image
                src={
                  (device === "mobile" && value.mobileImageUrl) ||
                  value.desktopImageUrl ||
                  defaultHeroBanner.desktopImageUrl
                }
                alt={value.altText}
                fill
                sizes="800px"
                className="object-cover"
              />
              <div
                className="absolute inset-0 bg-ink"
                style={{
                  opacity: value.overlayEnabled
                    ? overlayOpacity[value.overlayStrength]
                    : 0,
                }}
              />
              <span className="absolute bottom-6 left-5 right-5 text-background font-display text-2xl">
                SIVASAKTHI
                <br />
                <span className="text-sm font-body">
                  Hero text readability preview
                </span>
              </span>
            </div>
          </figure>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {(["desktopImageUrl", "mobileImageUrl"] as const).map(
          (target, index) => (
            <div
              key={target}
              className="rounded-xl border border-background/15 bg-background/[0.02] p-4 space-y-3"
            >
              <ImageUpload
                kind="hero"
                label={index ? "Mobile image (optional)" : "Desktop image"}
                disabled={disabled}
                onBusy={onBusy}
                onMessage={onMessage}
                onUploaded={(url) => update({ [target]: url })}
              />
              <button
                type="button"
                className={adminButton}
                disabled={disabled}
                onClick={() => {
                  if (
                    window.confirm(
                      "Reset this image to the approved fallback? The previous upload is deleted after publishing if unused elsewhere.",
                    )
                  )
                    update({ [target]: "" });
                }}
              >
                Reset to {index ? "desktop image" : "original salon photo"}
              </button>
            </div>
          ),
        )}
      </div>
      <label className="block text-sm">
        Image alt text
        <input
          className={adminField}
          value={value.altText}
          maxLength={1000}
          disabled={disabled}
          onChange={(event) => update({ altText: event.target.value })}
        />
      </label>
      <div className="flex flex-wrap items-center gap-6">
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={value.overlayEnabled}
            disabled={disabled}
            onChange={(event) =>
              update({ overlayEnabled: event.target.checked })
            }
          />
          Dark overlay
        </label>
        <label className="text-sm">
          Overlay strength
          <select
            className={adminField}
            disabled={disabled || !value.overlayEnabled}
            value={value.overlayStrength}
            onChange={(event) =>
              update({
                overlayStrength: event.target
                  .value as HeroBanner["overlayStrength"],
              })
            }
          >
            {["Light", "Medium", "Strong"].map((strength) => (
              <option key={strength}>{strength}</option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
