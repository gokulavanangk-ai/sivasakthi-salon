import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import {
  imageLimits,
  optimiseImage,
  validateUploadRequest,
} from "../src/lib/image-validation";
import {
  contentSchema,
  defaultContent,
  imageReferences,
} from "../src/data/content";

test("hero accepts 8 MB; other image kinds accept only 5 MB", () => {
  for (const kind of ["hero", "gallery", "service", "style"] as const) {
    const size = imageLimits[kind];
    assert.equal(
      validateUploadRequest({
        kind,
        name: "photo.JPG",
        mime: "image/jpeg",
        size,
      }),
      kind,
    );
    assert.throws(() =>
      validateUploadRequest({
        kind,
        name: "photo.jpg",
        mime: "image/jpeg",
        size: size + 1,
      }),
    );
  }
});
test("rejects SVG, unsupported extensions, zero-length files and invalid kinds", () => {
  for (const value of [
    { kind: "hero", name: "bad.svg", mime: "image/svg+xml", size: 100 },
    { kind: "hero", name: "bad.svg", mime: "image/jpeg", size: 100 },
    { kind: "hero", name: "bad.jpg", mime: "image/jpeg", size: 0 },
    { kind: "toString", name: "x.jpg", mime: "image/jpeg", size: 100 },
  ])
    assert.throws(() => validateUploadRequest(value));
});
test("decodes supported image bytes and re-encodes metadata-free WebP", async () => {
  for (const format of ["jpeg", "png", "webp", "avif"] as const) {
    const buffer = await sharp({
      create: { width: 120, height: 80, channels: 3, background: "#C8914A" },
    })
      .toFormat(format)
      .toBuffer();
    const result = await optimiseImage(buffer, "hero", `image/${format}`);
    const metadata = await sharp(result.data).metadata();
    assert.equal(metadata.format, "webp");
    assert.equal(metadata.width, 120);
    assert.equal(metadata.height, 80);
    assert.equal(metadata.exif, undefined);
  }
});
test("rejects fake JPG bytes, SVG renamed JPG, and MIME mismatch", async () => {
  await assert.rejects(
    optimiseImage(Buffer.from("fake image"), "hero", "image/jpeg"),
  );
  await assert.rejects(
    optimiseImage(
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
      ),
      "hero",
      "image/jpeg",
    ),
  );
  const png = await sharp({
    create: { width: 2, height: 2, channels: 3, background: "black" },
  })
    .png()
    .toBuffer();
  await assert.rejects(optimiseImage(png, "hero", "image/jpeg"));
});
test("rejects decompression bombs and oversized actual byte buffers", async () => {
  const large = await sharp({
    create: { width: 7000, height: 6000, channels: 3, background: "black" },
  })
    .png()
    .toBuffer();
  await assert.rejects(optimiseImage(large, "hero", "image/png"));
  await assert.rejects(
    optimiseImage(Buffer.alloc(5 * 1024 * 1024 + 1), "gallery", "image/png"),
  );
});
test("resizes service images inside stable dimensions", async () => {
  const original = await sharp({
    create: { width: 2200, height: 1000, channels: 3, background: "black" },
  })
    .jpeg()
    .toBuffer();
  const result = await optimiseImage(original, "service", "image/jpeg");
  assert.equal(result.info.width, 1800);
  assert.equal(result.info.height, 818);
});
test("published content rejects browser base64, disk routes, foreign hosts and developer copy fields", () => {
  assert.ok(contentSchema.safeParse(defaultContent).success);
  for (const src of [
    "data:image/png;base64,AAAA",
    "/api/hero/image/local.webp",
    "https://evil.example/image.webp",
  ])
    assert.equal(
      contentSchema.safeParse({
        ...defaultContent,
        hero: { ...defaultContent.hero, desktopImageUrl: src },
      }).success,
      false,
    );
  assert.equal(
    contentSchema.safeParse({ ...defaultContent, brand: "Changed brand" })
      .success,
    false,
  );
  assert.equal(
    contentSchema.safeParse({
      ...defaultContent,
      services: defaultContent.services.map((service, index) =>
        index ? service : { ...service, items: ["Invented service"] },
      ),
    }).success,
    false,
  );
});
test("preserves order and visibility and rejects duplicate gallery IDs", () => {
  const gallery = [...defaultContent.gallery]
    .reverse()
    .map((photo) => ({ ...photo, visible: false }));
  const parsed = contentSchema.parse({ ...defaultContent, gallery });
  assert.deepEqual(parsed.gallery, gallery);
  assert.equal(
    contentSchema.safeParse({
      ...defaultContent,
      gallery: [gallery[0], gallery[0]],
    }).success,
    false,
  );
  assert.equal(imageReferences(defaultContent).length, 2);
});
