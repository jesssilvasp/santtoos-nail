import { db } from "@/db";
import { clients, appointments, services } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";

interface Ctx {
  params: Promise<{ id: string }>;
}

/* GET admin — dados da cliente + histórico de agendamentos */
export async function GET(_req: Request, ctx: Ctx) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();
  const { id } = await ctx.params;
  const clientId = Number(id);
  if (!Number.isInteger(clientId)) {
    return Response.json({ error: "ID inválido." }, { status: 400 });
  }

  const clientRows = await db
    .select()
    .from(clients)
    .where(eq(clients.id, clientId))
    .limit(1);
  const client = clientRows[0];
  if (!client) {
    return Response.json({ error: "Cliente não encontrada." }, { status: 404 });
  }

  const history = await db
    .select({
      id: appointments.id,
      serviceName: services.name,
      date: appointments.date,
      startTime: appointments.startTime,
      endTime: appointments.endTime,
      status: appointments.status,
      source: appointments.source,
    })
    .from(appointments)
    .leftJoin(services, eq(appointments.serviceId, services.id))
    .where(eq(appointments.clientId, clientId))
    .orderBy(desc(appointments.date), desc(appointments.startTime));

  return Response.json({ client, history });
}

