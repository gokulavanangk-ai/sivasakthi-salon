import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { requireAdmin } from "@/lib/admin-auth";
import { apiError, ApiError, readJson } from "@/lib/api-error";
import { cloudTokens } from "@/lib/media-store";
import { database } from "@/lib/db";
import { imageLimits, type ImageKind } from "@/lib/image-validation";
export async function POST(request: Request) {
  try {
    const body = (await readJson(request)) as HandleUploadBody;
    await requireAdmin(request);
    if (body.type !== "blob.generate-client-token")
      throw new ApiError(400, "Unsupported upload request.");
    const { staging } = cloudTokens();
    const result = await handleUpload({
      body,
      request,
      token: staging,
      onBeforeGenerateToken: async (pathname) => {
        const ticket = (
          await database().query(
            "SELECT * FROM salon_uploads WHERE stage_path = $1 AND status = 'pending' AND expires_at > now()",
            [pathname],
          )
        ).rows[0];
        if (!ticket)
          throw new ApiError(400, "Upload expired. Choose the image again.");
        return {
          allowedContentTypes: [ticket.claimed_mime],
          maximumSizeInBytes: imageLimits[ticket.kind as ImageKind],
          validUntil: Date.now() + 10 * 60 * 1000,
          addRandomSuffix: false,
          allowOverwrite: false,
          ttlDays: 1,
        };
      },
    });
    return Response.json(result);
  } catch (error) {
    return apiError(error);
  }
}
