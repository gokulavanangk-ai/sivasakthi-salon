import { ZodError } from "zod";
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}
export function apiError(error: unknown) {
  if (error instanceof ApiError)
    return Response.json(
      { error: error.message, ...(error.code ? { code: error.code } : {}) },
      { status: error.status },
    );
  if (error instanceof ZodError)
    return Response.json(
      { error: error.issues[0]?.message || "Invalid content." },
      { status: 400 },
    );
  if (error instanceof Error && error.message === "SETUP_REQUIRED")
    return Response.json(
      {
        error:
          "Cloud storage and database setup is incomplete. Contact the site developer.",
      },
      { status: 503 },
    );
  console.error(
    "Admin operation failed",
    error instanceof Error ? error.name : "Unknown error",
  );
  return Response.json(
    {
      error:
        "The operation could not complete. Your published content is unchanged unless Save already succeeded. Please retry.",
    },
    { status: 503 },
  );
}
export async function readJson(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, "Missing request body.");
  let bytes = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 256000) {
      await reader.cancel();
      throw new ApiError(413, "Content request is too large.");
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new ApiError(400, "Invalid request body.");
  }
}
