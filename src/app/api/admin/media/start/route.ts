import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { apiError, readJson } from "@/lib/api-error";
import { startUpload } from "@/lib/media-store";
const schema = z
  .object({
    kind: z.string(),
    name: z.string().max(255),
    mime: z.string(),
    size: z.number(),
  })
  .strict();
export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    return Response.json(
      await startUpload(schema.parse(await readJson(request))),
    );
  } catch (error) {
    return apiError(error);
  }
}
