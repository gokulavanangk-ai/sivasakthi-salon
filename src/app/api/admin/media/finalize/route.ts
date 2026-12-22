import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { ApiError, apiError, readJson } from "@/lib/api-error";
import { finaliseUpload } from "@/lib/media-store";
import {
  MediaFailure,
  logFinalizeFailure,
  mediaOperation,
} from "@/lib/media-failure";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    await mediaOperation(
      "finalize.authenticate",
      "DATABASE_QUERY_FAILED",
      "Could not verify the admin session.",
      () => requireAdmin(request),
    );
    let id: string;
    try {
      ({ id } = z
        .object({ id: z.uuid() })
        .strict()
        .parse(await readJson(request)));
    } catch (error) {
      throw new MediaFailure(
        error instanceof ApiError ? error.status : 400,
        "INVALID_UPLOAD_REQUEST",
        "The upload request is invalid. Choose the image again.",
        "finalize.request_validation",
        error,
      );
    }
    return Response.json(await finaliseUpload(id));
  } catch (error) {
    const failure =
      error instanceof MediaFailure
        ? error
        : new MediaFailure(
            503,
            "FINALIZE_FAILED",
            "Image finalization failed. Please retry or contact the site developer.",
            "finalize.unexpected",
            error,
          );
    logFinalizeFailure(failure);
    return apiError(failure);
  }
}
