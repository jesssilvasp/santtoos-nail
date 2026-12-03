import { db } from "@/db";
import { clients, appointments } from "@/db/schema";
import { eq, desc, sql } from "drizzle-orm";
import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";

export async function GET(req: Request) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();

  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? "";

  const rows = await db
    .select({
      id: clients.id,
      name: clients.name,
      phone: clients.phone,
      notes: clients.notes,
      createdAt: clients.createdAt,
      total: sql<number>`count(${appointments.id})::int`,
      lastAt: sql<string>`max(${appointments.date})`,
    })
    .from(clients)
    .leftJoin(appointments, eq(appointments.clientId, clients.id))
    .where(
      q.trim()
        ? sql`(${clients.name} ILIKE ${`%${q.trim().replace(/[%_]/g, "")}%`})`
        : undefined
    )
    .groupBy(clients.id, appointments.id)
    .orderBy(desc(clients.createdAt))
    .limit(200);

  return Response.json({ clients: rows });
}

