"use client";

import { useCallback, useEffect, useState } from "react";

interface Item {
  id: number;
  title: string;
  imageUrl: string;
  category: string;
}

export default function GaleriaPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState("Clássicas");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const notify = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(""), 3000);
  };

  const load = useCallback(() => {
    fetch("/api/gallery")
      .then(async (r) => {
        if (r.ok) {
          const d = await r.json();
          setItems(d.gallery);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, imageUrl: url, category }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Erro ao adicionar.");
      setTitle("");
      setUrl("");
      load();
      notify("Foto adicionada à galeria.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao adicionar.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: Item) => {
    if (!window.confirm(`Remover "${item.title || item.category}" da galeria?`))
      return;
    const res = await fetch(`/api/gallery/${item.id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Foto removida.");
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

      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-blush-600">
          Portfólio
        </p>
        <h1 className="font-serif text-3xl font-semibold text-ink-900">
          Galeria
        </h1>
      </header>

      {/* Formulário de adição */}
      <form
        onSubmit={add}
        className="grid gap-3 rounded-3xl border border-cream-200 bg-white p-5 shadow-sm sm:grid-cols-[1fr_1.4fr_0.7fr_auto] sm:items-end"
      >
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
            Título
          </span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex.: French com foil"
            className="w-full rounded-xl border border-cream-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
            URL da imagem *
          </span>
          <input
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://…"
            className="w-full rounded-xl border border-cream-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
            Categoria
          </span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-cream-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
          >
            {["Clássicas", "Gel & Brilho", "Alongamento", "Nail Art", "Pés", "Geral"].map(
              (c) => (
                <option key={c}>{c}</option>
              )
            )}
          </select>
        </label>
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-ink-900 px-6 py-2.5 text-sm font-bold text-cream-50 transition hover:bg-blush-700 disabled:opacity-60"
        >
          {saving ? "Adicionando…" : "+ Adicionar"}
        </button>
        {error && (
          <p className="text-sm text-blush-700 sm:col-span-4">{error}</p>
        )}
      </form>

      {/* Grade */}
      {loading ? (
        <p className="rounded-3xl border border-cream-200 bg-white p-8 text-center text-sm text-ink-500">
          Carregando…
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="group relative overflow-hidden rounded-2xl border border-cream-200 bg-white"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imageUrl}
                alt={item.title || item.category}
                loading="lazy"
                className="aspect-square w-full object-cover"
              />
              <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-ink-900">
                    {item.title || "Sem título"}
                  </p>
                  <p className="text-[10px] uppercase tracking-wide text-ink-400">
                    {item.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(item)}
                  aria-label="Remover foto"
                  className="rounded-full p-2 text-ink-400 transition hover:bg-red-100 hover:text-red-600"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

