import { db } from "@/db";
import { testimonials } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: Request, ctx: Ctx) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();
  const { id } = await ctx.params;
  const itemId = Number(id);

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const patch: Record<string, unknown> = {};
    if (typeof body.name === "string") patch.name = body.name.trim();
    if (typeof body.service === "string") patch.service = body.service.trim();
    if (typeof body.text === "string") patch.text = body.text.trim();
    if (typeof body.rating === "number")
      patch.rating = Math.min(5, Math.max(1, Math.round(body.rating)));
    if (typeof body.active === "boolean") patch.active = body.active;

    const updated = await db
      .update(testimonials)
      .set(patch)
      .where(eq(testimonials.id, itemId))
      .returning();

    if (!updated[0]) {
      return Response.json(
        { error: "Depoimento não encontrado." },
        { status: 404 }
      );
    }
    return Response.json({ ok: true, item: updated[0] });
  } catch {
    return Response.json(
      { error: "Erro ao atualizar depoimento." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();
  const { id } = await ctx.params;
  const itemId = Number(id);

  const deleted = await db
    .delete(testimonials)
    .where(eq(testimonials.id, itemId))
    .returning({ id: testimonials.id });

  if (!deleted[0]) {
    return Response.json(
      { error: "Depoimento não encontrado." },
      { status: 404 }
    );
  }
  return Response.json({ ok: true });
}

