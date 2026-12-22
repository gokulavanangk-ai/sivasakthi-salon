import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { apiError, readJson } from "@/lib/api-error";
import { deleteMedia } from "@/lib/media-store";
export const maxDuration = 60;
export async function DELETE(request: Request) {
  try {
    await requireAdmin(request);
    const { url } = z
      .object({ url: z.string().url().max(2048) })
      .strict()
      .parse(await readJson(request));
    await deleteMedia(url);
    return Response.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
