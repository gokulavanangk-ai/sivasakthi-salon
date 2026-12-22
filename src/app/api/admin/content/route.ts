import { revalidatePath } from "next/cache";
import { isAdmin, requireAdmin } from "@/lib/admin-auth";
import { publishContent, readContent } from "@/lib/content-store";
import { apiError, ApiError, readJson } from "@/lib/api-error";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function GET() {
  try {
    if (!(await isAdmin())) throw new ApiError(401, "Please sign in.");
    return Response.json(await readContent(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiError(error);
  }
}
export async function PUT(request: Request) {
  try {
    await requireAdmin(request);
    const result = await publishContent(await readJson(request));
    revalidatePath("/");
    revalidatePath("/api/content");
    return Response.json(result);
  } catch (error) {
    return apiError(error);
  }
}
