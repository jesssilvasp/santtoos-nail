import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";

export async function GET() {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();
  return Response.json({ admin });
}

