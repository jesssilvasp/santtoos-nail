import { db } from "@/db";
import {
  settings,
  services,
  appointments,
  timeBlocks,
  clients,
  gallery,
  testimonials,
  type SettingsRow,
  type AppointmentRow,
  type TimeBlockRow,
} from "@/db/schema";
import { eq, and, asc, desc, gte, lte, or } from "drizzle-orm";

/* Leitura segura das configurações (não quebra se o banco estiver vazio) */
export async function getSettingsSafe(): Promise<SettingsRow | null> {
  if (!process.env.DATABASE_URL) return null;

  try {
    const rows = await db.select().from(settings).limit(1);
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export async function getServicesPublic() {
  return db
    .select()
    .from(services)
    .where(eq(services.active, true))
    .orderBy(asc(services.order));
}

export async function getTestimonialsPublic() {
  return db
    .select()
    .from(testimonials)
    .where(eq(testimonials.active, true))
    .orderBy(asc(testimonials.id));
}

export async function getGalleryPublic() {
  return db
    .select()
    .from(gallery)
    .orderBy(asc(gallery.order), asc(gallery.id));
}

export interface DayAgendaData {
  appointments: AppointmentRow[];
  blocks: TimeBlockRow[];
}

/* Agenda de um dia (todos os status + bloqueios) */
export async function getDayAgenda(dateStr: string): Promise<DayAgendaData> {
  const [appts, blocks] = await Promise.all([
    db
      .select()
      .from(appointments)
      .where(eq(appointments.date, dateStr))
      .orderBy(asc(appointments.startTime)),
    db.select().from(timeBlocks).where(eq(timeBlocks.date, dateStr)),
  ]);
  return { appointments: appts, blocks };
}

export interface RangeAgendaData {
  appointments: AppointmentRow[];
  blocks: TimeBlockRow[];
}

/* Agenda em intervalo de datas (inclusivo) */
export async function getRangeAgenda(
  from: string,
  to: string
): Promise<RangeAgendaData> {
  const [appts, blocks] = await Promise.all([
    db
      .select()
      .from(appointments)
      .where(and(gte(appointments.date, from), lte(appointments.date, to)))
      .orderBy(asc(appointments.date), asc(appointments.startTime)),
    db
      .select()
      .from(timeBlocks)
      .where(and(gte(timeBlocks.date, from), lte(timeBlocks.date, to))),
  ]);
  return { appointments: appts, blocks };
}

/* Busca ou cria cliente pelo telefone (normalizado) */
export async function upsertClient(
  name: string,
  phone: string
): Promise<number> {
  const digits = phone.replace(/\D/g, "");
  const existing = await db
    .select()
    .from(clients)
    .where(eq(clients.phone, digits))
    .limit(1);
  if (existing[0]) return existing[0].id;
  const inserted = await db
    .insert(clients)
    .values({ name: name.trim(), phone: digits })
    .returning({ id: clients.id });
  return inserted[0].id;
}

/* Próximos atendimentos (pendentes ou confirmados) a partir de hoje */
export async function upcomingAppointments(limit = 5): Promise<
  (AppointmentRow & { serviceName: string })[]
> {
  return db
    .select({
      id: appointments.id,
      clientId: appointments.clientId,
      name: appointments.name,
      phone: appointments.phone,
      serviceId: appointments.serviceId,
      serviceName: services.name,
      date: appointments.date,
      startTime: appointments.startTime,
      endTime: appointments.endTime,
      status: appointments.status,
      source: appointments.source,
      notes: appointments.notes,
      createdAt: appointments.createdAt,
    })
    .from(appointments)
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .where(
      and(
        gte(appointments.date, new Date().toISOString().slice(0, 10)),
        or(
          eq(appointments.status, "confirmado"),
          eq(appointments.status, "pendente")
        )
      )
    )
    .orderBy(asc(appointments.date), asc(appointments.startTime))
    .limit(limit);
}

export async function clientAppointments(clientId: number) {
  return db
    .select({
      id: appointments.id,
      serviceName: services.name,
      date: appointments.date,
      startTime: appointments.startTime,
      endTime: appointments.endTime,
      status: appointments.status,
      source: appointments.source,
      createdAt: appointments.createdAt,
    })
    .from(appointments)
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .where(eq(appointments.clientId, clientId))
    .orderBy(desc(appointments.date), desc(appointments.startTime));
}

