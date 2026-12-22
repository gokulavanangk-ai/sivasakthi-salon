import { ApiError } from "./api-error";

export class MediaFailure extends ApiError {
  constructor(
    status: number,
    code: string,
    publicMessage: string,
    public operation: string,
    public originalError?: unknown,
  ) {
    super(status, publicMessage, code);
    this.name = "MediaFailure";
  }
}

export function configurationSnapshot(env: Record<string, string | undefined> = process.env) {
  const present = (key: string) => Boolean(env[key]?.trim());
  return {
    hasDatabaseUrl: present("DATABASE_URL"),
    hasPublicBlobToken: present("BLOB_READ_WRITE_TOKEN"),
    hasStagingBlobToken: present("BLOB_STAGING_READ_WRITE_TOKEN"),
    hasPublicBlobHost: present("BLOB_PUBLIC_HOST"),
    hasAppOrigin: present("APP_ORIGIN"),
  };
}

const safeNames = new Set([
  "Error",
  "TypeError",
  "RangeError",
  "AbortError",
  "ApiError",
  "MediaFailure",
  "ZodError",
  "BlobError",
  "BlobAccessError",
  "BlobUnknownError",
  "BlobNotFoundError",
  "BlobStoreNotFoundError",
  "BlobStoreSuspendedError",
  "BlobServiceNotAvailable",
  "BlobServiceRateLimited",
  "BlobFileTooLargeError",
  "BlobContentTypeNotAllowedError",
  "BlobClientTokenExpiredError",
  "BlobPreconditionFailedError",
]);
const databaseReasons: Record<string, string> = {
  "42P01":
    "The required database table is missing. Run the database migration.",
  "42501": "The database role lacks permission for this operation.",
  "23505": "A database uniqueness constraint rejected the write.",
  "28P01": "Database authentication failed.",
  "53300": "The database connection limit was reached.",
  "57P01": "The database connection was interrupted.",
  ECONNREFUSED: "The database connection was refused.",
  ETIMEDOUT: "The database connection timed out.",
  ENOTFOUND: "The service hostname could not be resolved.",
};
export async function mediaOperation<T>(
  operation: string,
  code: string,
  message: string,
  work: () => Promise<T>,
): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof MediaFailure) throw error;
    if (error instanceof ApiError)
      throw new MediaFailure(
        error.status,
        error.code || code,
        error.message,
        operation,
        error,
      );
    const reason =
      error &&
      typeof error === "object" &&
      "code" in error &&
      typeof error.code === "string"
        ? databaseReasons[error.code]
        : undefined;
    throw new MediaFailure(503, code, reason || message, operation, error);
  }
}

export function finalizeLogRecord(
  error: MediaFailure,
  env: Record<string, string | undefined> = process.env,
) {
  const original = error.originalError;
  const name =
    original instanceof Error && safeNames.has(original.name)
      ? original.name
      : error.name;
  // Never serialize SDK/SQL messages or original stacks: they may echo request
  // bodies, credentials or binary data. The controlled wrapper retains a useful
  // server call stack and the operation identifies the exact failed dependency.
  const frames = (error.stack || "")
    .split("\n")
    .filter((line) => /^\s+at .+:\d+:\d+\)?$/.test(line))
    .slice(0, 16)
    .map((line) =>
      line.replace(
        /(?:https?|postgres(?:ql)?):\/\/[^\s)]+/gi,
        "[REDACTED_URL]",
      ),
    );
  const redact = (text: string) => {
    let value = text.replace(
      /(?:https?|postgres(?:ql)?):\/\/[^\s)]+/gi,
      "[REDACTED_URL]",
    );
    for (const [key, secret] of Object.entries(env)) {
      if (
        secret &&
        /(?:TOKEN|SECRET|PASSWORD|COOKIE|DATABASE_URL|AUTHORIZATION)/i.test(key)
      ) {
        value = value.split(secret).join("[REDACTED]");
        value = value.split(encodeURIComponent(secret)).join("[REDACTED]");
      }
    }
    return value;
  };
  const message = redact(error.message);
  const stack = redact(`${name}: ${message}\n${frames.join("\n")}`);
  return {
    ...configurationSnapshot(env),
    operation: error.operation,
    errorName: name,
    errorMessage: message,
    stack,
  };
}
export function logFinalizeFailure(error: MediaFailure) {
  console.error(JSON.stringify(finalizeLogRecord(error)));
}
