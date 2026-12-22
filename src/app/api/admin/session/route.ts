import { isAdmin, login, logout, sameOrigin } from "@/lib/admin-auth";
import { apiError, ApiError, readJson } from "@/lib/api-error";
export async function GET() {
  try {
    return Response.json(
      { authenticated: await isAdmin() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
export async function POST(request: Request) {
  try {
    if (!sameOrigin(request))
      throw new ApiError(403, "Sign in from the salon website.");
    const { email, password } = await readJson(request);
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      password.length > 1000 ||
      !(await login(email, password))
    )
      throw new ApiError(401, "Sign-in failed. Check your email and password.");
    return Response.json({ authenticated: true });
  } catch (error) {
    return apiError(error);
  }
}
export async function DELETE(request: Request) {
  try {
    if (!sameOrigin(request)) throw new ApiError(403, "Request not allowed.");
    await logout();
    return Response.json({ authenticated: false });
  } catch (error) {
    return apiError(error);
  }
}
