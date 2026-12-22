import { requireAdmin } from "@/lib/admin-auth";
import { apiError } from "@/lib/api-error";
export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    return Response.json(
      { error: "Use the cloud upload flow in the updated admin dashboard." },
      { status: 410 },
    );
  } catch (error) {
    return apiError(error);
  }
}
