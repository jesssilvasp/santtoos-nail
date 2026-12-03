"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatDateBR } from "@/lib/format";

interface DashData {
  stats: { total: number; today: number; activeToday: number; clients: number };
  topServices: { name: string; count: number }[];
  upcoming: {
    id: number;
    name: string;
    phone: string;
    serviceName: string;
    date: string;
    startTime: string;
    status: string;
    source: string;
  }[];
}

export default function AdminDashboard() {
  const [data, setData] = useState<DashData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/dashboard")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? "Erro ao carregar.");
        setData(d);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return <p className="text-sm text-red-600">{error}</p>;
  }
  if (!data) {
    return (
      <div className="flex items-center gap-3 text-sm text-ink-500">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-blush-400 border-t-transparent" />
        Carregando painel…
      </div>
    );
  }

  const cards = [
    {
      label: "Total de agendamentos",
      value: data.stats.total,
      hint: "histórico completo",
      accent: "text-ink-900",
    },
    {
      label: "Agendamentos de hoje",
      value: data.stats.today,
      hint: `${data.stats.activeToday} ativos`,
      accent: "text-blush-700",
    },
    {
      label: "Clientes cadastradas",
      value: data.stats.clients,
      hint: "base de contatos",
      accent: "text-gold-600",
    },
    {
      label: "Serviços mais procurados",
      value: data.topServices[0]?.count ?? 0,
      hint: data.topServices[0]?.name ?? "—",
      accent: "text-ink-900",
    },
  ];

  const maxTop = Math.max(1, ...data.topServices.map((t) => t.count));

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-blush-600">
            Visão geral
          </p>
          <h1 className="font-serif text-3xl font-semibold text-ink-900">
            Dashboard
          </h1>
        </div>
        <Link
          href="/admin/agenda"
          className="rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-cream-50 transition hover:bg-blush-700"
        >
          Abrir agenda →
        </Link>
      </header>

      {/* Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-3xl border border-cream-200 bg-white p-5 shadow-sm"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400">
              {c.label}
            </p>
            <p className={`mt-2 font-serif text-4xl font-semibold ${c.accent}`}>
              {c.value}
            </p>
            <p className="mt-1 truncate text-xs text-ink-500">{c.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Próximos atendimentos */}
        <div className="rounded-3xl border border-cream-200 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-semibold text-ink-900">
            Próximos atendimentos
          </h2>
          {data.upcoming.length === 0 ? (
            <p className="mt-4 rounded-xl bg-cream-100 p-4 text-sm text-ink-500">
              Nenhum atendimento agendado para os próximos dias.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-cream-100">
              {data.upcoming.map((a) => {
                const f = formatDateBR(a.date);
                return (
                  <li
                    key={a.id}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-blush-100 leading-none">
                        <span className="text-sm font-bold text-blush-700">
                          {a.startTime}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-ink-900">
                          {a.name}
                        </p>
                        <p className="truncate text-xs text-ink-500">
                          {a.serviceName} · {f.short}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={a.status} />
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Top serviços */}
        <div className="rounded-3xl border border-cream-200 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-semibold text-ink-900">
            Serviços mais procurados
          </h2>
          {data.topServices.length === 0 ? (
            <p className="mt-4 rounded-xl bg-cream-100 p-4 text-sm text-ink-500">
              Ainda sem dados de agendamentos.
            </p>
          ) : (
            <ul className="mt-5 space-y-4">
              {data.topServices.map((t) => (
                <li key={t.name}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-semibold text-ink-800">{t.name}</span>
                    <span className="text-xs font-bold text-ink-400">
                      {t.count}x
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-cream-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blush-400 to-gold-400"
                      style={{ width: `${(t.count / maxTop) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    pendente: { label: "Pendente", cls: "bg-gold-200/60 text-gold-600" },
    confirmado: { label: "Confirmado", cls: "bg-emerald-100 text-emerald-700" },
    concluido: { label: "Concluído", cls: "bg-cream-200 text-ink-500" },
    cancelado: { label: "Cancelado", cls: "bg-red-100 text-red-600" },
  };
  const m = map[status] ?? { label: status, cls: "bg-cream-200 text-ink-500" };
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${m.cls}`}
    >
      {m.label}
    </span>
  );
}

export function SourceBadge({ source }: { source: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    site: { label: "Site", cls: "bg-blush-100 text-blush-700" },
    whatsapp: { label: "WhatsApp", cls: "bg-emerald-100 text-emerald-700" },
    manual: { label: "Manual", cls: "bg-cream-200 text-ink-500" },
  };
  const m = map[source] ?? { label: source, cls: "bg-cream-200 text-ink-500" };
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${m.cls}`}
    >
      {m.label}
    </span>
  );
}

