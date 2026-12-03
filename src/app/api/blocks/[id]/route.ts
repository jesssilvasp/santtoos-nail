import { db } from "@/db";
import { timeBlocks } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionAdmin, jsonUnauthorized } from "@/lib/auth";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const admin = await getSessionAdmin();
  if (!admin) return jsonUnauthorized();
  const { id } = await ctx.params;
  const blockId = Number(id);

  const deleted = await db
    .delete(timeBlocks)
    .where(eq(timeBlocks.id, blockId))
    .returning({ id: timeBlocks.id });

  if (!deleted[0]) {
    return Response.json({ error: "Bloqueio não encontrado." }, { status: 404 });
  }
  return Response.json({ ok: true });
}

