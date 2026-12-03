import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";

/* GET público: expõe apenas dados de vitrine */
export async function GET() {
  const rows = await db.select().from(settings).limit(1);
  const s = rows[0];
  if (!s) return Response.json({ settings: null });
  return Response.json({
    settings: {
      storeName: s.storeName,
      tagline: s.tagline,
      whatsapp: s.whatsapp,
      phone: s.phone,
      address: s.address,
      mapQuery: s.mapQuery,
      instagram: s.instagram,
      openTime: s.openTime,
      closeTime: s.closeTime,
      workDays: s.workDays,
    },
  });
}

/* PUT admin: atualiza configurações */
export async function PUT(req: Request) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();

  try {
    const b = (await req.json()) as Record<string, unknown>;
    const patch: Record<string, unknown> = {};

    const strFields = [
      "storeName",
      "tagline",
      "aboutTitle",
      "aboutText",
      "whatsapp",
      "phone",
      "address",
      "mapQuery",
      "instagram",
      "openTime",
      "closeTime",
      "workDays",
    ] as const;
    for (const f of strFields) {
      if (typeof b[f] === "string") patch[f] = (b[f] as string).trim();
    }
    const intFields = ["slotInterval", "bufferMinutes", "minAdvanceMinutes"] as const;
    for (const f of intFields) {
      if (typeof b[f] === "number")
        patch[f] = Math.max(0, Math.round(b[f] as number));
    }
    if (patch.whatsapp) {
      patch.whatsapp = String(patch.whatsapp).replace(/\D/g, "");
    }
    if (patch.slotInterval && Number(patch.slotInterval) < 5) {
      patch.slotInterval = 5;
    }

    const updated = await db
      .update(settings)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(settings.id, 1))
      .returning();

    if (!updated[0]) {
      return Response.json(
        { error: "Configurações não encontradas." },
        { status: 404 }
      );
    }
    return Response.json({ ok: true, settings: updated[0] });
  } catch {
    return Response.json(
      { error: "Erro ao salvar configurações." },
      { status: 500 }
    );
  }
}

