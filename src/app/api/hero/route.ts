import { readContent } from "@/lib/content-store";
import { apiError } from "@/lib/api-error";
export async function GET() {
  try {
    return Response.json((await readContent()).hero, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiError(error);
  }
}
