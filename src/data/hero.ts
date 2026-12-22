import { mediaAssets } from "./site";

export type HeroBanner = {
  desktopImageUrl: string;
  mobileImageUrl: string;
  altText: string;
  overlayEnabled: boolean;
  overlayStrength: "Light" | "Medium" | "Strong";
  updatedAt: string | null;
};

export const defaultHeroBanner: HeroBanner = {
  desktopImageUrl: mediaAssets.storefront.src,
  mobileImageUrl: "",
  altText: mediaAssets.storefront.alt,
  overlayEnabled: true,
  overlayStrength: "Strong",
  updatedAt: null,
};

export const overlayOpacity = { Light: 0.35, Medium: 0.55, Strong: 0.75 } as const;
