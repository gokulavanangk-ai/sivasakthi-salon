import "server-only";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import { database } from "./db";
import {
  imageLimits,
  optimiseImage,
  validateUploadRequest,
  type ImageKind,
} from "./image-validation";
import { imageReferences } from "@/data/content";
import { ApiError } from "./api-error";
import {
  requireBlobConfiguration,
  requireDatabaseConfiguration,
  requireAppOrigin,
} from "./media-config";
import {
  MediaFailure,
  mediaOperation,
  logFinalizeFailure,
} from "./media-failure";
export function cloudTokens() {
  return requireBlobConfiguration();
}
export async function startUpload(input: {
  kind: string;
  name: string;
  mime: string;
  size: number;
}) {
  cloudTokens();
  const kind = validateUploadRequest(input);
  const id = randomUUID();
  const path = `salon/staging/${id}`;
  const count = await database().query(
    "SELECT count(*)::int AS count FROM salon_uploads WHERE created_at > now() - interval '1 hour'",
  );
  if (count.rows[0].count >= 100)
    throw new ApiError(429, "Upload limit reached. Please try again later.");
  await database().query(
    "INSERT INTO salon_uploads (id, kind, stage_path, claimed_mime, original_size) VALUES ($1, $2, $3, $4, $5)",
    [id, kind, path, input.mime, input.size],
  );
  return { id, pathname: path };
}
export async function finaliseUpload(id: string) {
  requireDatabaseConfiguration();
  requireAppOrigin();
  const { token, staging, host } = cloudTokens();
  const client = await mediaOperation(
    "finalize.database_connect",
    "DATABASE_CONNECTION_FAILED",
    "Could not connect to the upload database.",
    () => database().connect(),
  );
  let transactionOpen = false;
  try {
    await mediaOperation(
      "finalize.database_begin",
      "DATABASE_WRITE_FAILED",
      "Could not start the upload transaction.",
      () => client.query("BEGIN"),
    );
    transactionOpen = true;
    const row = (
      await mediaOperation(
        "finalize.database_read",
        "DATABASE_QUERY_FAILED",
        "Could not read the upload record.",
        () =>
          client.query("SELECT * FROM salon_uploads WHERE id = $1 FOR UPDATE", [
            id,
          ]),
      )
    ).rows[0];
    if (!row)
      throw new MediaFailure(
        404,
        "UPLOAD_NOT_FOUND",
        "Upload not found. Choose the file again.",
        "finalize.database_read",
      );
    if (row.status === "ready") {
      await mediaOperation(
        "finalize.database_commit",
        "DATABASE_WRITE_FAILED",
        "Could not commit the upload transaction.",
        () => client.query("COMMIT"),
      );
      transactionOpen = false;
      return { id, url: row.public_url, width: row.width, height: row.height };
    }
    if (
      row.status !== "pending" ||
      new Date(row.expires_at).getTime() < Date.now()
    )
      throw new MediaFailure(
        410,
        "UPLOAD_EXPIRED",
        "Upload expired. Choose the file again.",
        "finalize.database_read",
      );
    const source = await mediaOperation(
      "finalize.staging_read",
      "STAGING_BLOB_READ_FAILED",
      "Could not read the private staging image. Check the staging store credential and retry.",
      () =>
        get(row.stage_path, {
          access: "private",
          token: staging,
          useCache: false,
        }),
    );
    if (!source || source.statusCode !== 200 || !source.stream)
      throw new MediaFailure(
        409,
        "STAGING_IMAGE_NOT_READY",
        "Upload has not finished. Please retry.",
        "finalize.staging_read",
      );
    const bytes = await mediaOperation(
      "finalize.staging_stream",
      "STAGING_BLOB_READ_FAILED",
      "The private image transfer was interrupted. Please retry.",
      async () => {
        const reader = source.stream.getReader();
        const chunks: Uint8Array[] = [];
        let size = 0;
        try {
          while (true) {
            const part = await reader.read();
            if (part.done) break;
            size += part.value.length;
            if (size > imageLimits[row.kind as ImageKind]) {
              await reader.cancel();
              throw new MediaFailure(
                413,
                "IMAGE_TOO_LARGE",
                "Image exceeds the allowed size.",
                "finalize.staging_stream",
              );
            }
            chunks.push(part.value);
          }
        } finally {
          reader.releaseLock();
        }
        if (size !== row.original_size)
          throw new MediaFailure(
            400,
            "IMAGE_SIZE_MISMATCH",
            "Uploaded file size did not match. Choose the image again.",
            "finalize.staging_stream",
          );
        return Buffer.concat(chunks);
      },
    );
    const output = await mediaOperation(
      "finalize.image_processing",
      "IMAGE_PROCESSING_FAILED",
      "Could not process this image. Export a supported still image and retry.",
      () => optimiseImage(bytes, row.kind, row.claimed_mime),
    );
    const path = `salon/media/${id}.webp`;
    const blob = await mediaOperation(
      "finalize.public_upload",
      "PUBLIC_BLOB_UPLOAD_FAILED",
      "Could not save the optimized image to the public Blob store. Check its credential and access mode.",
      () =>
        put(path, output.data, {
          access: "public",
          token,
          addRandomSuffix: false,
          allowOverwrite: true,
          contentType: "image/webp",
          cacheControlMaxAge: 31536000,
        }),
    );
    if (new URL(blob.url).hostname.toLowerCase() !== host)
      throw new MediaFailure(
        503,
        "PUBLIC_BLOB_HOST_MISMATCH",
        "BLOB_PUBLIC_HOST does not match the public store used by BLOB_READ_WRITE_TOKEN.",
        "finalize.public_host_check",
      );
    await mediaOperation(
      "finalize.database_write",
      "DATABASE_WRITE_FAILED",
      "Could not save the image metadata. Please retry.",
      () =>
        client.query(
          "UPDATE salon_uploads SET status = 'ready', public_url = $2, public_path = $3, width = $4, height = $5 WHERE id = $1",
          [id, blob.url, path, output.info.width, output.info.height],
        ),
    );
    await mediaOperation(
      "finalize.database_commit",
      "DATABASE_WRITE_FAILED",
      "Could not commit the image metadata. Please retry.",
      () => client.query("COMMIT"),
    );
    transactionOpen = false;
    try {
      await mediaOperation(
        "finalize.staging_cleanup",
        "STAGING_CLEANUP_FAILED",
        "Image saved, but the temporary private file could not be removed. Its automatic expiry remains active.",
        () => del(row.stage_path, { token: staging }),
      );
    } catch (error) {
      logFinalizeFailure(error as MediaFailure);
    }
    return {
      id,
      url: blob.url,
      width: output.info.width,
      height: output.info.height,
    };
  } catch (error) {
    if (transactionOpen) {
      try {
        await mediaOperation(
          "finalize.database_rollback",
          "DATABASE_ROLLBACK_FAILED",
          "Upload rollback failed. Retry before publishing this image.",
          () => client.query("ROLLBACK"),
        );
      } catch (rollbackError) {
        logFinalizeFailure(rollbackError as MediaFailure);
      }
    }
    throw error;
  } finally {
    client.release();
  }
}
export async function deleteMedia(url: string) {
  const { token } = cloudTokens();
  const client = await database().connect();
  let path: string;
  try {
    await client.query("BEGIN");
    const current = (
      await client.query(
        "SELECT document FROM salon_content WHERE id = 1 FOR UPDATE",
      )
    ).rows[0]?.document;
    if (current && imageReferences(current).includes(url))
      throw new ApiError(
        409,
        "This image is published. Remove it from content and save before deleting it.",
      );
    const record = (
      await client.query(
        "SELECT * FROM salon_uploads WHERE public_url = $1 FOR UPDATE",
        [url],
      )
    ).rows[0];
    if (!record) throw new ApiError(404, "Uploaded image not found.");
    if (record.status === "deleted") {
      await client.query("COMMIT");
      return;
    }
    path = record.public_path;
    await client.query(
      "UPDATE salon_uploads SET status = 'deleting' WHERE id = $1",
      [record.id],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  await del(path, { token });
  await database().query(
    "UPDATE salon_uploads SET status = 'deleted' WHERE public_url = $1",
    [url],
  );
}
