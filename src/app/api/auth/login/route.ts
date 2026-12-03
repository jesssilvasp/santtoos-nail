import { db } from "@/db";
import { admins } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  verifyPassword,
  createSessionToken,
  setSessionCookie,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email, password } = (await req.json()) as {
      email?: string;
      password?: string;
    };
    if (!email || !password) {
      return Response.json(
        { error: "Informe e-mail e senha." },
        { status: 400 }
      );
    }

    const rows = await db
      .select()
      .from(admins)
      .where(eq(admins.email, email.trim().toLowerCase()))
      .limit(1);
    const admin = rows[0];

    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      return Response.json(
        { error: "E-mail ou senha incorretos." },
        { status: 401 }
      );
    }

    const token = await createSessionToken(admin.id);
    await setSessionCookie(token);

    return Response.json({
      ok: true,
      admin: { id: admin.id, name: admin.name, email: admin.email },
    });
  } catch {
    return Response.json({ error: "Erro ao autenticar." }, { status: 500 });
  }
}

