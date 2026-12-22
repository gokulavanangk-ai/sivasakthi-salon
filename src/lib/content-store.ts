import "server-only";
import { database } from "./db";
import {
  contentSchema,
  defaultContent,
  imageReferences,
  type SiteContent,
} from "@/data/content";
import { ApiError } from "./api-error";
import { deleteMedia } from "./media-store";
export async function readContent(): Promise<SiteContent> {
  if (!process.env.DATABASE_URL) return defaultContent;
  const result = await database().query(
    "SELECT document, version FROM salon_content WHERE id = 1",
  );
  return result.rows.length
    ? contentSchema.parse({
        ...result.rows[0].document,
        version: result.rows[0].version,
      })
    : defaultContent;
}
export async function publishContent(input: unknown) {
  let next = contentSchema.parse(input);
  const client = await database().connect();
  let removed: string[] = [];
  try {
    await client.query("BEGIN");
    await client.query(
      "INSERT INTO salon_content (id, document) VALUES (1, $1) ON CONFLICT DO NOTHING",
      [JSON.stringify(defaultContent)],
    );
    const current = (
      await client.query(
        "SELECT document, version FROM salon_content WHERE id = 1 FOR UPDATE",
      )
    ).rows[0];
    if (next.version !== current.version)
      throw new ApiError(
        409,
        "Another admin saved changes. Reload published content before editing again.",
      );
    // Older admin clients do not send About; preserve the currently published image.
    if (input && typeof input === "object" && !("about" in input)) {
      next = { ...next, about: contentSchema.parse({ ...current.document, version: current.version }).about };
    }
    const references = imageReferences(next);
    const cloud = references.filter((url) => url.startsWith("https:"));
    if (cloud.length) {
      const valid = await client.query(
        "SELECT public_url FROM salon_uploads WHERE public_url = ANY($1::text[]) AND status = 'ready' FOR UPDATE",
        [cloud],
      );
      if (valid.rows.length !== cloud.length)
        throw new ApiError(
          400,
          "An image is unavailable or not validated. Upload it again before saving.",
        );
    }
    const approved = new Set(imageReferences(defaultContent));
    if (references.some((url) => url.startsWith("/") && !approved.has(url)))
      throw new ApiError(
        400,
        "Only approved original salon images can be selected.",
      );
    removed = imageReferences(current.document).filter(
      (url) => url.startsWith("https:") && !references.includes(url),
    );
    next.version++;
    next.hero.updatedAt = new Date().toISOString();
    await client.query(
      "UPDATE salon_content SET document = $1, version = $2, updated_at = now() WHERE id = 1",
      [JSON.stringify(next), next.version],
    );
    // Queue cleanup in the same transaction so a network failure after commit
    // cannot lose the list of files which still need deletion.
    if (removed.length) {
      await client.query(
        "UPDATE salon_uploads SET status = 'deleting' WHERE public_url = ANY($1::text[]) AND status = 'ready'",
        [removed],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  const cleanup = await Promise.allSettled(
    removed.map((url) => deleteMedia(url)),
  );
  return {
    content: next,
    warning: cleanup.some((result) => result.status === "rejected")
      ? "Content published. Some unused files could not be deleted; retry storage cleanup."
      : null,
  };
}
