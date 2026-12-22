import { requireAdmin } from "@/lib/admin-auth";
import { apiError } from "@/lib/api-error";
import { deleteMedia } from "@/lib/media-store";
import { database } from "@/lib/db";
import { readContent } from "@/lib/content-store";
import { imageReferences } from "@/data/content";
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    const used = imageReferences(await readContent());
    const rows = await database().query(
      "SELECT public_url FROM salon_uploads WHERE (status = 'deleting' OR (status = 'ready' AND created_at < now() - interval '24 hours')) AND NOT (public_url = ANY($1::text[])) LIMIT 30",
      [used],
    );
    await database().query(
      "UPDATE salon_uploads SET status = 'expired' WHERE status = 'pending' AND expires_at < now()",
    );
    const results = await Promise.allSettled(
      rows.rows.map((row) => deleteMedia(row.public_url)),
    );
    return Response.json({
      remaining: results.filter((item) => item.status === "rejected").length,
    });
  } catch (error) {
    return apiError(error);
  }
}
