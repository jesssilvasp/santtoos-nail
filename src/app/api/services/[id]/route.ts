import { db } from "@/db";
import { services } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: Request, ctx: Ctx) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();
  const { id } = await ctx.params;
  const serviceId = Number(id);
  if (!Number.isInteger(serviceId)) {
    return Response.json({ error: "ID inválido." }, { status: 400 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const patch: Record<string, unknown> = {};

    if (typeof body.name === "string") patch.name = body.name.trim();
    if (typeof body.description === "string")
      patch.description = body.description.trim();
    if (typeof body.priceNote === "string") patch.priceNote = body.priceNote.trim();
    if (typeof body.imageUrl === "string") patch.imageUrl = body.imageUrl.trim();
    if (typeof body.category === "string")
      patch.category = body.category.trim() || "Mãos";
    if (typeof body.order === "number") patch.order = Math.round(body.order);
    if (typeof body.duration === "number")
      patch.duration = Math.max(10, Math.round(body.duration));
    if (typeof body.priceCents === "number")
      patch.priceCents = Math.max(0, Math.round(body.priceCents));
    if (typeof body.active === "boolean") patch.active = body.active;

    const updated = await db
      .update(services)
      .set(patch)
      .where(eq(services.id, serviceId))
      .returning();

    if (!updated[0]) {
      return Response.json({ error: "Serviço não encontrado." }, { status: 404 });
    }
    return Response.json({ ok: true, service: updated[0] });
  } catch {
    return Response.json({ error: "Erro ao atualizar serviço." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();
  const { id } = await ctx.params;
  const serviceId = Number(id);

  const deleted = await db
    .delete(services)
    .where(eq(services.id, serviceId))
    .returning({ id: services.id });

  if (!deleted[0]) {
    return Response.json({ error: "Serviço não encontrado." }, { status: 404 });
  }
  return Response.json({ ok: true });
}

