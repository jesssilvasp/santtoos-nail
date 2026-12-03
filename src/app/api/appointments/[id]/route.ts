import { db } from "@/db";
import { appointments } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";

interface Ctx {
  params: Promise<{ id: string }>;
}

const VALID_STATUS = ["pendente", "confirmado", "concluido", "cancelado"];

/* PATCH admin — altera status (confirmar, concluir, cancelar) ou dados */
export async function PATCH(req: Request, ctx: Ctx) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();
  const { id } = await ctx.params;
  const apptId = Number(id);
  if (!Number.isInteger(apptId)) {
    return Response.json({ error: "ID inválido." }, { status: 400 });
  }

  try {
    const body = (await req.json()) as {
      status?: string;
      notes?: string;
    };
    const patch: Record<string, unknown> = {};

    if (body.status) {
      if (!VALID_STATUS.includes(body.status)) {
        return Response.json(
          { error: "Status inválido." },
          { status: 400 }
        );
      }
      patch.status = body.status;
    }
    if (typeof body.notes === "string") patch.notes = body.notes.trim();

    const updated = await db
      .update(appointments)
      .set(patch)
      .where(eq(appointments.id, apptId))
      .returning();

    if (!updated[0]) {
      return Response.json(
        { error: "Agendamento não encontrado." },
        { status: 404 }
      );
    }
    return Response.json({ ok: true, appointment: updated[0] });
  } catch {
    return Response.json(
      { error: "Erro ao atualizar agendamento." },
      { status: 500 }
    );
  }
}

/* DELETE admin — remove agendamento */
export async function DELETE(_req: Request, ctx: Ctx) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();
  const { id } = await ctx.params;
  const apptId = Number(id);

  const deleted = await db
    .delete(appointments)
    .where(eq(appointments.id, apptId))
    .returning({ id: appointments.id });

  if (!deleted[0]) {
    return Response.json(
      { error: "Agendamento não encontrado." },
      { status: 404 }
    );
  }
  return Response.json({ ok: true });
}

