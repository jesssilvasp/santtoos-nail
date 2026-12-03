import { db } from "@/db";
import { timeBlocks } from "@/db/schema";
import { and, asc, gte, lte } from "drizzle-orm";
import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

/* GET admin — lista bloqueios em intervalo */
export async function GET(req: Request) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();

  const url = new URL(req.url);
  const from = url.searchParams.get("from") ?? "0000-01-01";
  const to = url.searchParams.get("to") ?? "9999-12-31";

  const rows = await db
    .select()
    .from(timeBlocks)
    .where(and(gte(timeBlocks.date, from), lte(timeBlocks.date, to)))
    .orderBy(asc(timeBlocks.date), asc(timeBlocks.startTime));

  return Response.json({ blocks: rows });
}

/* POST admin — cria bloqueio */
export async function POST(req: Request) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();

  try {
    const body = (await req.json()) as {
      date?: string;
      startTime?: string;
      endTime?: string;
      reason?: string;
    };
    const date = body.date ?? "";
    const startTime = body.startTime ?? "";
    const endTime = body.endTime ?? "";
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !/^\d{2}:\d{2}$/.test(startTime) ||
      !/^\d{2}:\d{2}$/.test(endTime)
    ) {
      return Response.json(
        { error: "Data ou horários inválidos." },
        { status: 400 }
      );
    }
    if (startTime >= endTime) {
      return Response.json(
        { error: "O horário final deve ser maior que o inicial." },
        { status: 400 }
      );
    }

    const inserted = await db
      .insert(timeBlocks)
      .values({
        date,
        startTime,
        endTime,
        reason: (body.reason ?? "").trim(),
      })
      .returning();

    return Response.json({ ok: true, block: inserted[0] }, { status: 201 });
  } catch {
    return Response.json(
      { error: "Erro ao criar bloqueio." },
      { status: 500 }
    );
  }
}

