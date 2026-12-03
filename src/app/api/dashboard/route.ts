import { db } from "@/db";
import { appointments, services, clients } from "@/db/schema";
import { and, eq, ne, inArray, sql, count, desc } from "drizzle-orm";
import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";
import { upcomingAppointments } from "@/lib/db-helpers";
import { todayStr } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();

  const today = todayStr();

  const [totalRows, todayRows, activeTodayRows, clientRows, topServices] =
    await Promise.all([
      db
        .select({ n: count() })
        .from(appointments)
        .where(ne(appointments.status, "cancelado")),
      db
        .select({ n: count() })
        .from(appointments)
        .where(
          and(eq(appointments.date, today), ne(appointments.status, "cancelado"))
        ),
      db
        .select({ n: count() })
        .from(appointments)
        .where(
          and(
            eq(appointments.date, today),
            inArray(appointments.status, ["pendente", "confirmado"])
          )
        ),
      db.select({ n: count() }).from(clients),
      db
        .select({
          serviceName: services.name,
          n: count(),
        })
        .from(appointments)
        .innerJoin(services, eq(appointments.serviceId, services.id))
        .where(ne(appointments.status, "cancelado"))
        .groupBy(services.name)
        .orderBy(desc(sql`count(*)`))
        .limit(5),
    ]);

  const upcoming = await upcomingAppointments(5);

  return Response.json({
    stats: {
      total: totalRows[0]?.n ?? 0,
      today: todayRows[0]?.n ?? 0,
      activeToday: activeTodayRows[0]?.n ?? 0,
      clients: clientRows[0]?.n ?? 0,
    },
    topServices: topServices.map((t) => ({
      name: t.serviceName,
      count: t.n,
    })),
    upcoming,
  });
}

