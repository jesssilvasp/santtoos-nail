import { db } from "@/db";
import { services } from "@/db/schema";
import { asc } from "drizzle-orm";
import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";

export async function GET() {
  const rows = await db
    .select()
    .from(services)
    .orderBy(asc(services.order), asc(services.id));
  return Response.json({ services: rows });
}

export async function POST(req: Request) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();

  try {
    const body = (await req.json()) as {
      name?: string;
      description?: string;
      duration?: number;
      priceCents?: number;
      priceNote?: string;
      imageUrl?: string;
      category?: string;
      order?: number;
    };
    if (!body.name || body.name.trim().length < 2) {
      return Response.json(
        { error: "Informe o nome do serviço." },
        { status: 400 }
      );
    }

    const maxRows = await db
      .select({ m: services.order })
      .from(services)
      .orderBy(asc(services.order))
      .limit(1);
    const nextOrder = body.order ?? (maxRows[0]?.m ?? 0) + 1;

    const inserted = await db
      .insert(services)
      .values({
        name: body.name.trim(),
        description: (body.description ?? "").trim(),
        duration: Math.max(10, Math.round(body.duration ?? 45)),
        priceCents: Math.max(0, Math.round(body.priceCents ?? 0)),
        priceNote: (body.priceNote ?? "").trim(),
        imageUrl: body.imageUrl?.trim() ?? "",
        category: (body.category ?? "Mãos").trim() || "Mãos",
        order: nextOrder,
        active: true,
      })
      .returning();
    return Response.json({ ok: true, service: inserted[0] }, { status: 201 });
  } catch {
    return Response.json({ error: "Erro ao criar serviço." }, { status: 500 });
  }
}

