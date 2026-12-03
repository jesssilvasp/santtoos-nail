"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDateBR, initials } from "@/lib/format";
import { StatusBadge, SourceBadge } from "../page";

interface Client {
  id: number;
  name: string;
  phone: string;
  notes: string;
  total: number;
  lastAt: string | null;
  createdAt: string;
}

interface HistoryItem {
  id: number;
  serviceName: string | null;
  date: string;
  startTime: string;
  status: string;
  source: string;
}

export default function ClientesPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Client | null>(null);
  const [history, setHistory] = useState<HistoryItem[] | null>(null);

  const load = useCallback(async (q = "") => {
    setLoading(true);
    try {
      const res = await fetch(`/api/clients${q ? `?q=${encodeURIComponent(q)}` : ""}`);
      if (res.ok) {
        const d = await res.json();
        setClients(d.clients);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const t = window.setTimeout(() => load(query), 300);
    return () => window.clearTimeout(t);
  }, [query, load]);

  const open = async (c: Client) => {
    setSelected(c);
    setHistory(null);
    const res = await fetch(`/api/clients/${c.id}`);
    if (res.ok) {
      const d = await res.json();
      setHistory(d.history);
    }
  };

  const wa = (phone: string) =>
    `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(
      "Olá! Aqui é da Santtoos Nails. "
    )}`;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-blush-600">
            Base de contatos
          </p>
          <h1 className="font-serif text-3xl font-semibold text-ink-900">
            Clientes
          </h1>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nome…"
          className="w-56 rounded-full border border-cream-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
        />
      </header>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        {/* Lista */}
        <div className="rounded-3xl border border-cream-200 bg-white shadow-sm">
          <div className="max-h-[34rem] overflow-y-auto">
            {loading ? (
              <p className="p-8 text-center text-sm text-ink-500">
                Carregando…
              </p>
            ) : clients.length === 0 ? (
              <p className="p-8 text-center text-sm text-ink-500">
                Nenhuma cliente encontrada. As clientes aparecem aqui
                automaticamente ao agendar.
              </p>
            ) : (
              <ul className="divide-y divide-cream-100">
                {clients.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => open(c)}
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-cream-50 ${
                        selected?.id === c.id ? "bg-blush-50" : ""
                      }`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush-100 font-serif text-sm font-semibold text-blush-700">
                        {initials(c.name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-ink-900">
                          {c.name}
                        </span>
                        <span className="block text-xs text-ink-400">
                          {c.phone}
                        </span>
                      </span>
                      <span className="shrink-0 text-right text-xs">
                        <span className="block font-bold text-ink-700">
                          {c.total} {c.total === 1 ? "agendamento" : "agendamentos"}
                        </span>
                        {c.lastAt && (
                          <span className="text-ink-400">
                            últ. {formatDateBR(c.lastAt).iso}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Detalhe */}
        <div className="rounded-3xl border border-cream-200 bg-white p-6 shadow-sm">
          {!selected ? (
            <div className="flex h-full min-h-64 flex-col items-center justify-center text-center text-sm text-ink-400">
              <svg className="mb-3 h-10 w-10 text-cream-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
              </svg>
              Selecione uma cliente para ver o histórico
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blush-100 font-serif text-lg font-semibold text-blush-700">
                    {initials(selected.name)}
                  </span>
                  <div>
                    <p className="font-serif text-xl font-semibold text-ink-900">
                      {selected.name}
                    </p>
                    <p className="text-sm text-ink-500">{selected.phone}</p>
                  </div>
                </div>
                <a
                  href={wa(selected.phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-wa-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-wa-600"
                >
                  WhatsApp
                </a>
              </div>

              <h3 className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-ink-400">
                Histórico de agendamentos
              </h3>
              {history === null ? (
                <p className="mt-3 text-sm text-ink-500">Carregando…</p>
              ) : history.length === 0 ? (
                <p className="mt-3 rounded-xl bg-cream-100 p-4 text-sm text-ink-500">
                  Sem agendamentos registrados.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {history.map((h) => (
                    <li
                      key={h.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-cream-200 bg-cream-50 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-ink-900">
                          {h.serviceName ?? "Serviço"}
                        </p>
                        <p className="text-xs text-ink-500">
                          {formatDateBR(h.date).short} · {h.startTime}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <SourceBadge source={h.source} />
                        <StatusBadge status={h.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

