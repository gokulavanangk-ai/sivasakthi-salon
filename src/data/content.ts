import { z } from "zod";
import { defaultHeroBanner } from "./hero";
import { aboutContent, defaultFaqs, defaultGallery, defaultServices } from "./site";
const text = z.string().trim().max(1000);
const image = z
  .string()
  .max(2048)
  .refine(
    (value) =>
      value === "" ||
      /^\/images\/[a-z0-9.-]+$/i.test(value) ||
      /^https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\/salon\/media\/[a-f0-9-]+\.webp$/.test(
        value,
      ),
    "Choose a validated salon image.",
  );
export const heroSchema = z
  .object({
    desktopImageUrl: image,
    mobileImageUrl: image,
    altText: text.min(1, "Add descriptive hero image alt text before publishing."),
    overlayEnabled: z.boolean(),
    overlayStrength: z.enum(["Light", "Medium", "Strong"]),
    updatedAt: z.string().nullable(),
  })
  .strict();
const serviceSchema = z
  .object({
    id: text.min(1),
    number: text,
    title: text.min(1),
    description: text,
    price: z.string().trim().max(80),
    image,
    alt: text,
    visible: z.boolean(),
    items: z.array(text).max(30),
  })
  .strict();
const gallerySchema = z
  .object({
    id: z.string().max(100),
    src: image.refine(Boolean, "Choose an image."),
    alt: text.min(1, "Add descriptive alt text for every gallery image."),
    caption: text,
    visible: z.boolean(),
  })
  .strict();
export const contentSchema = z
  .object({
    hero: heroSchema,
    about: z.object({ imageUrl: image, altText: text.min(1, "Add descriptive About image alt text.") }).strict().default({ imageUrl: "", altText: aboutContent.image.alt }),
    services: z.array(serviceSchema).max(4),
    gallery: z.array(gallerySchema).max(100),
    faqs: z
      .array(
        z
          .object({
            id: text.min(1),
            question: text.min(1),
            answer: text.min(1),
          })
          .strict(),
      )
      .max(50),
    version: z.number().int().nonnegative(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (
      value.services.length !== defaultServices.length ||
      new Set(value.services.map((s) => s.id)).size !==
        defaultServices.length ||
      value.services.some(
        (s) =>
          !defaultServices.some(
            (d) =>
              d.id === s.id &&
              d.number === s.number &&
              JSON.stringify(d.items) === JSON.stringify(s.items),
          ),
      )
    )
      ctx.addIssue({
        code: "custom",
        message:
          "Service categories and offering lists remain developer-controlled.",
      });
    for (const entries of [value.gallery, value.faqs])
      if (new Set(entries.map((item) => item.id)).size !== entries.length)
        ctx.addIssue({
          code: "custom",
          message: "Content IDs must be unique.",
        });
    for (const service of value.services)
      if (service.image && !service.alt.trim())
        ctx.addIssue({
          code: "custom",
          message: "Add descriptive alt text for each service image.",
        });
  });
export type SiteContent = z.infer<typeof contentSchema>;
export const defaultContent: SiteContent = {
  hero: defaultHeroBanner,
  about: { imageUrl: "", altText: aboutContent.image.alt },
  services: defaultServices,
  gallery: defaultGallery,
  faqs: defaultFaqs,
  version: 0,
};
export function imageReferences(content: SiteContent): string[] {
  return [
    ...new Set(
      [
        content.about?.imageUrl || "",
        content.hero.desktopImageUrl,
        content.hero.mobileImageUrl,
        ...content.services.map((s) => s.image),
        ...content.gallery.map((g) => g.src),
      ].filter(Boolean),
    ),
  ];
}
