import { cookies } from "next/headers";
import { clearSessionCookie, destroySessionToken } from "@/lib/auth";

export async function POST() {
  const store = await cookies();
  const token = store.get("sn_session")?.value;
  if (token) {
    try {
      await destroySessionToken(token);
    } catch {
      /* ignore */
    }
  }
  await clearSessionCookie();
  return Response.json({ ok: true });
}

