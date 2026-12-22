export async function GET() {
  return Response.json(
    {
      error:
        "Local uploads are retired. Re-upload legacy images through the cloud media manager.",
    },
    { status: 410 },
  );
}
