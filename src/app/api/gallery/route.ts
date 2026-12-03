import { db } from "@/db";
import { gallery } from "@/db/schema";
import { asc } from "drizzle-orm";
import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";

export async function GET() {
  const rows = await db
    .select()
    .from(gallery)
    .orderBy(asc(gallery.order), asc(gallery.id));
  return Response.json({ gallery: rows });
}

export async function POST(req: Request) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();

  try {
    const body = (await req.json()) as {
      title?: string;
      imageUrl?: string;
      category?: string;
    };
    if (!body.imageUrl || !/^https?:\/\//i.test(body.imageUrl)) {
      return Response.json(
        { error: "Informe uma URL de imagem válida (https://)." },
        { status: 400 }
      );
    }

    const maxRows = await db
      .select({ m: gallery.order })
      .from(gallery)
      .orderBy(asc(gallery.order))
      .limit(1);

    const inserted = await db
      .insert(gallery)
      .values({
        title: (body.title ?? "").trim(),
        imageUrl: body.imageUrl.trim(),
        category: (body.category ?? "Geral").trim() || "Geral",
        order: (maxRows[0]?.m ?? 0) + 1,
      })
      .returning();

    return Response.json({ ok: true, item: inserted[0] }, { status: 201 });
  } catch {
    return Response.json(
      { error: "Erro ao adicionar foto." },
      { status: 500 }
    );
  }
}

