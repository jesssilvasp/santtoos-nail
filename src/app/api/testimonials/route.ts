import { db } from "@/db";
import { testimonials } from "@/db/schema";
import { asc } from "drizzle-orm";
import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";

export async function GET() {
  const rows = await db
    .select()
    .from(testimonials)
    .orderBy(asc(testimonials.id));
  return Response.json({ testimonials: rows });
}

export async function POST(req: Request) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();

  try {
    const body = (await req.json()) as {
      name?: string;
      service?: string;
      text?: string;
      rating?: number;
    };
    if (!body.name?.trim() || !body.text?.trim()) {
      return Response.json(
        { error: "Informe nome e comentário." },
        { status: 400 }
      );
    }

    const inserted = await db
      .insert(testimonials)
      .values({
        name: body.name.trim(),
        service: (body.service ?? "").trim(),
        text: body.text.trim(),
        rating: Math.min(5, Math.max(1, Math.round(body.rating ?? 5))),
        active: true,
      })
      .returning();

    return Response.json({ ok: true, item: inserted[0] }, { status: 201 });
  } catch {
    return Response.json(
      { error: "Erro ao adicionar depoimento." },
      { status: 500 }
    );
  }
}

