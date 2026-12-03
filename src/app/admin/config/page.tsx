import { db } from "@/db";
import { settings } from "@/db/schema";
import SettingsForm from "@/components/admin/SettingsForm";

export const dynamic = "force-dynamic";

export default async function ConfigPage() {
  const rows = await db.select().from(settings).limit(1);
  const s = rows[0];

  return (
    <div className="space-y-6">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-blush-600">
          Personalização
        </p>
        <h1 className="font-serif text-3xl font-semibold text-ink-900">
          Configurações
        </h1>
      </header>

      {s ? (
        <SettingsForm initial={s} />
      ) : (
        <p className="rounded-3xl border border-cream-200 bg-white p-8 text-sm text-ink-500">
          Configurações não encontradas.
        </p>
      )}
    </div>
  );
}

