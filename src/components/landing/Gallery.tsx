"use client";

import { useEffect, useMemo, useState } from "react";

interface GalleryItem {
  id: number;
  title: string;
  category: string;
  imageUrl: string;
}

export default function Gallery({ items }: { items: GalleryItem[] }) {
  const [filter, setFilter] = useState("Todos");
  const [lightbox, setLightbox] = useState<number | null>(null);

  const categories = useMemo(
    () => ["Todos", ...Array.from(new Set(items.map((i) => i.category)))],
    [items]
  );

  const filtered = useMemo(
    () =>
      filter === "Todos" ? items : items.filter((i) => i.category === filter),
    [items, filter]
  );

  /* Navegação do lightbox com teclado */
  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight")
        setLightbox((i) => (i === null ? i : (i + 1) % filtered.length));
      if (e.key === "ArrowLeft")
        setLightbox((i) =>
          i === null ? i : (i - 1 + filtered.length) % filtered.length
        );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, filtered.length]);

  const current = lightbox !== null ? filtered[lightbox] : null;

  return (
    <div>
      {/* Filtros por categoria */}
      <div className="mb-8 flex flex-wrap justify-center gap-2">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setFilter(c);
              setLightbox(null);
            }}
            className={`rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-wide transition ${
              filter === c
                ? "border-ink-900 bg-ink-900 text-cream-50"
                : "border-cream-300 bg-white text-ink-500 hover:border-blush-400 hover:text-blush-700"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Grade em colunas */}
      <div className="columns-2 gap-3 sm:columns-3 [&>*]:mb-3">
        {filtered.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setLightbox(idx)}
            className="group relative block w-full break-inside-avoid overflow-hidden rounded-2xl border border-cream-200 bg-cream-100 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blush-400"
            aria-label={`Ampliar foto: ${item.title || item.category}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageUrl}
              alt={item.title || item.category}
              loading="lazy"
              className="w-full object-cover transition duration-500 group-hover:scale-[1.04]"
            />
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-900/60 via-transparent to-transparent opacity-0 transition duration-300 group-hover:opacity-100" />
            <span className="pointer-events-none absolute bottom-3 left-4 right-4 translate-y-2 text-sm font-semibold text-cream-50 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              {item.title}
              <span className="block text-[11px] font-normal text-cream-200">
                {item.category}
              </span>
            </span>
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="py-10 text-center text-sm text-ink-500">
          Nenhuma foto nesta categoria ainda.
        </p>
      )}

      {/* Lightbox */}
      {current && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-ink-900/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Visualização ampliada"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            aria-label="Fechar"
            className="absolute right-5 top-5 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20"
            onClick={() => setLightbox(null)}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Foto anterior"
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 sm:left-6"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox(
                (i) => (i === null ? i : (i - 1 + filtered.length) % filtered.length)
              );
            }}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>

          <figure
            className="max-h-full max-w-3xl animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.imageUrl}
              alt={current.title || current.category}
              className="max-h-[78dvh] w-auto rounded-2xl object-contain shadow-2xl"
            />
            <figcaption className="mt-3 text-center">
              <span className="font-serif text-lg text-cream-50">
                {current.title || current.category}
              </span>
              <span className="mt-0.5 block text-xs uppercase tracking-[0.2em] text-cream-200/70">
                {current.category}
              </span>
            </figcaption>
          </figure>

          <button
            type="button"
            aria-label="Próxima foto"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 sm:right-6"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox((i) => (i === null ? i : (i + 1) % filtered.length));
            }}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

