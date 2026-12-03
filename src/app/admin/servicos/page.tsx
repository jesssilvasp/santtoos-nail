"use client";

import { useCallback, useEffect, useState } from "react";
import { brl, durationLabel } from "@/lib/format";

interface Service {
  id: number;
  name: string;
  description: string;
  duration: number;
  priceCents: number;
  priceNote: string;
  imageUrl: string;
  category: string;
  active: boolean;
  order: number;
}

const emptyForm = {
  name: "",
  description: "",
  duration: 45,
  price: "45",
  priceNote: "",
  imageUrl: "",
  category: "Mãos",
};

export default function ServicosPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Service | null>(null);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState("");

  const notify = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(""), 3000);
  };

  const load = useCallback(() => {
    fetch("/api/services")
      .then(async (r) => {
        if (r.ok) {
          const d = await r.json();
          setServices(d.services);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleActive = async (s: Service) => {
    await fetch(`/api/services/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !s.active }),
    });
    load();
  };

  const remove = async (s: Service) => {
    if (!window.confirm(`Excluir o serviço "${s.name}"?`)) return;
    const res = await fetch(`/api/services/${s.id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Serviço excluído.");
      load();
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-cream-50 shadow-lg animate-fade-up">
          {toast}
        </div>
      )}

      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-blush-600">
            Catálogo
          </p>
          <h1 className="font-serif text-3xl font-semibold text-ink-900">
            Serviços
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-cream-50 transition hover:bg-blush-700"
        >
          + Novo serviço
        </button>
      </header>

      {loading ? (
        <div className="flex items-center gap-3 rounded-3xl border border-cream-200 bg-white p-8 text-sm text-ink-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-blush-400 border-t-transparent" />
          Carregando…
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {services.map((s) => (
            <div
              key={s.id}
              className={`flex gap-4 rounded-3xl border bg-white p-4 shadow-sm ${
                s.active ? "border-cream-200" : "border-cream-200 opacity-70"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={s.imageUrl || "about:blank"}
                alt=""
                className="h-24 w-24 shrink-0 rounded-2xl border border-cream-200 object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-serif text-lg font-semibold text-ink-900">
                      {s.name}
                    </p>
                    <p className="text-xs text-ink-500">
                      {durationLabel(s.duration)} · {brl(s.priceCents)}
                      {s.priceNote ? ` ${s.priceNote}` : ""} · {s.category}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleActive(s)}
                    aria-label={s.active ? "Desativar" : "Ativar"}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                      s.active ? "bg-emerald-500" : "bg-cream-300"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                        s.active ? "left-[22px]" : "left-0.5"
                      }`}
                    />
                  </button>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-ink-500">
                  {s.description}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(s)}
                    className="rounded-full bg-cream-100 px-4 py-1.5 text-xs font-bold text-ink-700 transition hover:bg-cream-200"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(s)}
                    className="rounded-full bg-cream-100 px-4 py-1.5 text-xs font-bold text-red-500 transition hover:bg-red-100"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {(editing || creating) && (
        <ServiceForm
          service={editing}
          onClose={() => {
            setEditing(null);
            setCreating(false);
          }}
          onSaved={() => {
            setEditing(null);
            setCreating(false);
            load();
            notify(editing ? "Serviço atualizado." : "Serviço criado.");
          }}
        />
      )}
    </div>
  );
}

function ServiceForm({
  service,
  onClose,
  onSaved,
}: {
  service: Service | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() =>
    service
      ? {
          name: service.name,
          description: service.description,
          duration: service.duration,
          price: (service.priceCents / 100).toString(),
          priceNote: service.priceNote,
          imageUrl: service.imageUrl,
          category: service.category,
        }
      : emptyForm
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (k: string, v: string | number) =>
    setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const priceCents = Math.round(
      (parseFloat(form.price.replace(",", ".")) || 0) * 100
    );
    const payload = {
      name: form.name,
      description: form.description,
      duration: Number(form.duration) || 30,
      priceCents,
      priceNote: form.priceNote,
      imageUrl: form.imageUrl,
      category: form.category,
    };
    try {
      const res = await fetch(
        service ? `/api/services/${service.id}` : "/api/services",
        {
          method: service ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Erro ao salvar.");
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar.");
      setSaving(false);
    }
  };

  const input =
    "w-full rounded-xl border border-cream-200 bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-200";

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-ink-900/50 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-cream-50 p-6 shadow-2xl animate-fade-up sm:rounded-3xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-ink-900">
            {service ? "Editar serviço" : "Novo serviço"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-full p-2 text-ink-500 hover:bg-cream-200"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3.5">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
              Nome *
            </span>
            <input
              required
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className={input}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
              Descrição
            </span>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              className={`${input} resize-none`}
            />
          </label>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
                Duração (min)
              </span>
              <input
                type="number"
                min={10}
                step={5}
                value={form.duration}
                onChange={(e) => set("duration", e.target.value)}
                className={input}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
                Preço (R$)
              </span>
              <input
                type="number"
                min={0}
                step={0.5}
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
                className={input}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
                Obs. preço
              </span>
              <input
                value={form.priceNote}
                onChange={(e) => set("priceNote", e.target.value)}
                placeholder="por unha"
                className={input}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
                Categoria
              </span>
              <input
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
                className={input}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
                URL da foto
              </span>
              <input
                value={form.imageUrl}
                onChange={(e) => set("imageUrl", e.target.value)}
                placeholder="https://…"
                className={input}
              />
            </label>
          </div>

          {error && (
            <p className="rounded-xl border border-blush-200 bg-blush-50 p-3 text-sm text-blush-700">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-5 py-2.5 text-sm font-semibold text-ink-500 hover:bg-cream-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-ink-900 px-6 py-2.5 text-sm font-bold text-cream-50 transition hover:bg-blush-700 disabled:opacity-60"
            >
              {saving ? "Salvando…" : "Salvar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

