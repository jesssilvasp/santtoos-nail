import { db } from "@/db";
import { services, appointments, timeBlocks } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSettingsSafe } from "@/lib/db-helpers";
import {
  buildBusyRanges,
  computeFreeSlots,
  isWorkday,
} from "@/lib/availability";
import { todayStr } from "@/lib/format";

export const dynamic = "force-dynamic";

/* GET /api/slots?date=YYYY-MM-DD&serviceId=1
   Retorna todos os horários possíveis e os livres para o serviço. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const date = url.searchParams.get("date") ?? "";
  const serviceId = Number(url.searchParams.get("serviceId") ?? "0");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isInteger(serviceId)) {
    return Response.json(
      { error: "Parâmetros inválidos." },
      { status: 400 }
    );
  }

  const s = await getSettingsSafe();
  if (!s) {
    return Response.json({ error: "Configurações não disponíveis." }, { status: 500 });
  }

  const svcRows = await db
    .select()
    .from(services)
    .where(eq(services.id, serviceId))
    .limit(1);
  const svc = svcRows[0];
  if (!svc || !svc.active) {
    return Response.json({ error: "Serviço não encontrado." }, { status: 404 });
  }

  const [dayAppts, dayBlocks] = await Promise.all([
    db
      .select({
        startTime: appointments.startTime,
        endTime: appointments.endTime,
        status: appointments.status,
      })
      .from(appointments)
      .where(eq(appointments.date, date)),
    db
      .select({
        startTime: timeBlocks.startTime,
        endTime: timeBlocks.endTime,
      })
      .from(timeBlocks)
      .where(eq(timeBlocks.date, date)),
  ]);

  const busy = buildBusyRanges(s, dayAppts, dayBlocks);
  const { all, free } = computeFreeSlots(s, svc.duration, date, busy);

  const workday = isWorkday(s, date);
  const past = date < todayStr();

  return Response.json({
    date,
    workday,
    past,
    openTime: s.openTime,
    closeTime: s.closeTime,
    serviceName: svc.name,
    duration: svc.duration,
    all,
    free,
  });
}

