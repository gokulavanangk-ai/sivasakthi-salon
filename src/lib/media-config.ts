import { MediaFailure } from "./media-failure";

export function publicBlobHost(value: string | undefined): string {
  const host = value?.trim().toLowerCase() || "";
  if (
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.public\.blob\.vercel-storage\.com$/.test(
      host,
    )
  ) {
    throw new MediaFailure(
      503,
      "PUBLIC_BLOB_HOST_INVALID",
      "BLOB_PUBLIC_HOST must be the actual public Blob URL hostname, without protocol, path, or a store_ ID prefix.",
      "finalize.configuration",
    );
  }
  return host;
}
export function requireDatabaseConfiguration() {
  if (!process.env.DATABASE_URL?.trim())
    throw new MediaFailure(
      503,
      "DATABASE_NOT_CONFIGURED",
      "The database connection is not configured.",
      "finalize.configuration",
    );
}
export function requireBlobConfiguration() {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  const staging = process.env.BLOB_STAGING_READ_WRITE_TOKEN?.trim();
  if (!token)
    throw new MediaFailure(
      503,
      "PUBLIC_BLOB_NOT_CONFIGURED",
      "The public Blob store credential is not configured.",
      "finalize.configuration",
    );
  if (!staging)
    throw new MediaFailure(
      503,
      "STAGING_BLOB_NOT_CONFIGURED",
      "The private staging Blob store credential is not configured.",
      "finalize.configuration",
    );
  const host = publicBlobHost(process.env.BLOB_PUBLIC_HOST);
  return { token, staging, host };
}
export function requireAppOrigin() {
  const value = process.env.APP_ORIGIN?.trim();
  if (!value)
    throw new MediaFailure(
      503,
      "APP_ORIGIN_NOT_CONFIGURED",
      "The application origin is not configured.",
      "finalize.configuration",
    );
  try {
    const url = new URL(value);
    if (
      url.origin !== value ||
      url.username ||
      url.password ||
      (url.protocol !== "https:" &&
        !(
          url.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
        ))
    )
      throw new Error();
  } catch {
    throw new MediaFailure(
      503,
      "APP_ORIGIN_INVALID",
      "APP_ORIGIN must be the exact HTTPS application origin, without a trailing slash or path.",
      "finalize.configuration",
    );
  }
}
