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
export function cloudTokens() {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  const staging = process.env.BLOB_STAGING_READ_WRITE_TOKEN;
  if (!token || !staging || !process.env.BLOB_PUBLIC_HOST)
    throw new Error("SETUP_REQUIRED");
  return { token, staging };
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
  const { token, staging } = cloudTokens();
  const client = await database().connect();
  try {
    await client.query("BEGIN");
    const row = (
      await client.query(
        "SELECT * FROM salon_uploads WHERE id = $1 FOR UPDATE",
        [id],
      )
    ).rows[0];
    if (!row)
      throw new ApiError(404, "Upload not found. Choose the file again.");
    if (row.status === "ready") {
      await client.query("COMMIT");
      return { id, url: row.public_url, width: row.width, height: row.height };
    }
    if (
      row.status !== "pending" ||
      new Date(row.expires_at).getTime() < Date.now()
    )
      throw new ApiError(410, "Upload expired. Choose the file again.");
    const source = await get(row.stage_path, {
      access: "private",
      token: staging,
      useCache: false,
    });
    if (!source || source.statusCode !== 200 || !source.stream)
      throw new ApiError(409, "Upload has not finished. Please retry.");
    const reader = source.stream.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.length;
      if (size > imageLimits[row.kind as ImageKind]) {
        await reader.cancel();
        throw new ApiError(413, "Image exceeds the allowed size.");
      }
      chunks.push(part.value);
    }
    if (size !== row.original_size)
      throw new ApiError(
        400,
        "Uploaded file size did not match. Choose the image again.",
      );
    const output = await optimiseImage(
      Buffer.concat(chunks),
      row.kind,
      row.claimed_mime,
    );
    const path = `salon/media/${id}.webp`;
    const blob = await put(path, output.data, {
      access: "public",
      token,
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "image/webp",
      cacheControlMaxAge: 31536000,
    });
    if (new URL(blob.url).hostname !== process.env.BLOB_PUBLIC_HOST)
      throw new Error("SETUP_REQUIRED");
    await client.query(
      "UPDATE salon_uploads SET status = 'ready', public_url = $2, public_path = $3, width = $4, height = $5 WHERE id = $1",
      [id, blob.url, path, output.info.width, output.info.height],
    );
    await client.query("COMMIT");
    await del(row.stage_path, { token: staging }).catch(() => {});
    return {
      id,
      url: blob.url,
      width: output.info.width,
      height: output.info.height,
    };
  } catch (error) {
    await client.query("ROLLBACK");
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
