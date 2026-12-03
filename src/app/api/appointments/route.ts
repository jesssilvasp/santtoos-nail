import { db } from "@/db";
import { services, appointments, timeBlocks } from "@/db/schema";
import {
  eq,
  and,
  desc,
  gte,
  lte,
  sql,
  or,
  type SQL,
} from "drizzle-orm";
import { getSettingsSafe, upsertClient } from "@/lib/db-helpers";
import {
  buildBusyRanges,
  computeFreeSlots,
  isWorkday,
  toHHMM,
  toMin,
} from "@/lib/availability";
import { todayStr } from "@/lib/format";
import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

/* ------------------------------------------------------------------ */
/* POST público — cria agendamento pelo site com validação completa    */
/* ------------------------------------------------------------------ */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      serviceId?: number;
      date?: string;
      startTime?: string;
      name?: string;
      phone?: string;
      notes?: string;
      status?: string;
      source?: string;
    };

    const serviceId = Number(body.serviceId);
    const date = (body.date ?? "").trim();
    const startTime = (body.startTime ?? "").trim();
    const name = (body.name ?? "").trim();
    const phoneDigits = (body.phone ?? "").replace(/\D/g, "");
    const notes = (body.notes ?? "").trim();
    // Admin pode criar manualmente com status/origem próprios
    const isAdmin = !!(await getSessionAdmin());

    if (!name || name.length < 3) {
      return Response.json(
        { error: "Informe seu nome completo." },
        { status: 400 }
      );
    }
    if (phoneDigits.length < 10) {
      return Response.json(
        { error: "Informe um telefone/WhatsApp válido com DDD." },
        { status: 400 }
      );
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(startTime)) {
      return Response.json(
        { error: "Data ou horário inválido." },
        { status: 400 }
      );
    }

    const s = await getSettingsSafe();
    if (!s) {
      return Response.json(
        { error: "Agenda indisponível no momento. Tente novamente." },
        { status: 500 }
      );
    }

    if (!isAdmin && date < todayStr()) {
      return Response.json(
        { error: "Não é possível agendar em datas passadas." },
        { status: 422 }
      );
    }
    if (!isWorkday(s, date)) {
      return Response.json(
        { error: "A clínica está fechada nesta data. Escolha outro dia." },
        { status: 422 }
      );
    }

    const svcRows = await db
      .select()
      .from(services)
      .where(eq(services.id, serviceId))
      .limit(1);
    const svc = svcRows[0];
    if (!svc || !svc.active) {
      return Response.json({ error: "Serviço indisponível." }, { status: 422 });
    }

    const endTime = toHHMM(toMin(startTime) + svc.duration);
    if (toMin(endTime) > toMin(s.closeTime)) {
      return Response.json(
        { error: "Este horário excede o horário de fechamento." },
        { status: 422 }
      );
    }

    // Valida disponibilidade no backend (mesma regra do frontend)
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

    if (!all.includes(startTime)) {
      return Response.json(
        { error: "Horário fora do intervalo de atendimento." },
        { status: 422 }
      );
    }
    if (!isAdmin && !free.includes(startTime)) {
      return Response.json(
        {
          error:
            "Este horário acabou de ser reservado. Por favor, escolha outro.",
        },
        { status: 409 }
      );
    }

    const clientId = await upsertClient(name, phoneDigits);
    const status =
      isAdmin && (body.status === "pendente" || body.status === "confirmado")
        ? body.status
        : "confirmado";
    const source =
      isAdmin && ["manual", "whatsapp", "site"].includes(body.source ?? "")
        ? (body.source as string)
        : "site";

    try {
      const inserted = await db
        .insert(appointments)
        .values({
          clientId,
          name,
          phone: phoneDigits,
          serviceId: svc.id,
          date,
          startTime,
          endTime,
          status,
          source,
          notes,
        })
        .returning();
      return Response.json(
        { ok: true, appointment: inserted[0] },
        { status: 201 }
      );
    } catch (err) {
      // Violação do índice único (concorrência) — horário já ocupado
      const code = (err as { code?: string })?.code;
      if (code === "23505") {
        return Response.json(
          {
            error:
              "Este horário acabou de ser reservado. Por favor, escolha outro.",
          },
          { status: 409 }
        );
      }
      throw err;
    }
  } catch {
    return Response.json(
      { error: "Erro ao criar agendamento. Tente novamente." },
      { status: 500 }
    );
  }
}

/* ------------------------------------------------------------------ */
/* GET admin — lista agendamentos (filtros: from, to, status, q)       */
/* ------------------------------------------------------------------ */
export async function GET(req: Request) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();

  const url = new URL(req.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  const status = url.searchParams.get("status") ?? "";
  const q = url.searchParams.get("q") ?? "";

  const conditions: SQL[] = [];
  if (from) conditions.push(gte(appointments.date, from));
  if (to) conditions.push(lte(appointments.date, to));
  if (status) conditions.push(eq(appointments.status, status));
  if (q.trim()) {
    const like = `%${q.trim().replace(/[%_]/g, "")}%`;
    conditions.push(
      or(
        sql`${appointments.name} ILIKE ${like}`,
        sql`${appointments.phone} ILIKE ${like}`
      )!
    );
  }

  const rows = await db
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
    .leftJoin(services, eq(appointments.serviceId, services.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(appointments.date), desc(appointments.startTime))
    .limit(300);

  return Response.json({ appointments: rows });
}

