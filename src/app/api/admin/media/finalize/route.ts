import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { apiError, readJson } from "@/lib/api-error";
import { finaliseUpload } from "@/lib/media-store";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    const { id } = z
      .object({ id: z.uuid() })
      .strict()
      .parse(await readJson(request));
    return Response.json(await finaliseUpload(id));
  } catch (error) {
    return apiError(error);
  }
}
