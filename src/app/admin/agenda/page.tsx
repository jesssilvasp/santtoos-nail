"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { StatusBadge, SourceBadge } from "../page";
import { formatDateBR, todayStr, WEEKDAYS_SHORT } from "@/lib/format";

interface Appt {
  id: number;
  name: string;
  phone: string;
  serviceName: string | null;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  source: string;
  notes: string;
}
interface Block {
  id: number;
  date: string;
  startTime: string;
  endTime: string;
  reason: string;
}
interface Service {
  id: number;
  name: string;
  duration: number;
}

type View = "dia" | "semana" | "mes" | "lista";

const pad = (n: number) => String(n).padStart(2, "0");
const toISO = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
const startOfWeek = (iso: string) =>
  addDays(iso, -new Date(`${iso}T12:00:00`).getDay());

export default function AgendaPage() {
  const [view, setView] = useState<View>("dia");
  const [cursor, setCursor] = useState(todayStr());
  const [appts, setAppts] = useState<Appt[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [workDays, setWorkDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [showNewAppt, setShowNewAppt] = useState(false);
  const [showNewBlock, setShowNewBlock] = useState(false);
  const [toast, setToast] = useState("");

  const range = useMemo(() => {
    switch (view) {
      case "semana": {
        const from = startOfWeek(cursor);
        return { from, to: addDays(from, 6) };
      }
      case "mes": {
        const d = new Date(`${cursor}T12:00:00`);
        const first = new Date(d.getFullYear(), d.getMonth(), 1);
        const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
        return { from: toISO(first), to: toISO(last) };
      }
      case "lista": {
        const from = todayStr();
        return { from, to: addDays(from, 30) };
      }
      default:
        return { from: cursor, to: cursor };
    }
  }, [view, cursor]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3500);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        from: range.from,
        to: range.to,
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      const [aRes, bRes] = await Promise.all([
        fetch(`/api/appointments?${qs}`),
        fetch(`/api/blocks?${qs}`),
      ]);
      const aData = await aRes.json();
      const bData = await bRes.json();
      if (aRes.ok) setAppts(aData.appointments);
      if (bRes.ok) setBlocks(bData.blocks);
    } catch {
      notify("Erro ao carregar a agenda.");
    } finally {
      setLoading(false);
    }
  }, [range.from, range.to, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    fetch("/api/services").then(async (r) => {
      if (r.ok) {
        const d = await r.json();
        setServices(d.services.filter((s: { active: boolean }) => s.active));
      }
    });
    fetch("/api/settings").then(async (r) => {
      if (r.ok) {
        const d = await r.json();
        if (d.settings?.workDays) {
          setWorkDays(
            d.settings.workDays
              .split(",")
              .map((x: string) => Number(x.trim()))
              .filter((n: number) => !Number.isNaN(n))
          );
        }
      }
    });
  }, []);

  const patchStatus = async (id: number, status: string) => {
    const res = await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(
        status === "cancelado"
          ? "Agendamento cancelado."
          : status === "concluido"
            ? "Atendimento concluído."
            : "Agendamento confirmado."
      );
      await load();
    } else {
      notify("Não foi possível atualizar.");
    }
  };

  const removeAppt = async (id: number) => {
    if (!window.confirm("Remover este agendamento permanentemente?")) return;
    const res = await fetch(`/api/appointments/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Agendamento removido.");
      await load();
    }
  };

  const removeBlock = async (id: number) => {
    const res = await fetch(`/api/blocks/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Bloqueio removido.");
      await load();
    }
  };

  const shift = (n: number) => {
    if (view === "dia") setCursor((c) => addDays(c, n));
    if (view === "semana") setCursor((c) => addDays(c, n * 7));
    if (view === "mes")
      setCursor((c) => {
        const d = new Date(`${c}T12:00:00`);
        return toISO(new Date(d.getFullYear(), d.getMonth() + n, 1));
      });
  };

  const byDay = (day: string) =>
    appts
      .filter((a) => a.date === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const activeCount = (day: string) =>
    byDay(day).filter((a) => a.status !== "cancelado").length;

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
            Gestão
          </p>
          <h1 className="font-serif text-3xl font-semibold text-ink-900">
            Agenda
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowNewAppt(true)}
            className="rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-cream-50 transition hover:bg-blush-700"
          >
            + Agendamento
          </button>
          <button
            type="button"
            onClick={() => setShowNewBlock(true)}
            className="rounded-full border border-ink-900/20 bg-white px-5 py-2.5 text-sm font-semibold text-ink-800 transition hover:border-ink-900"
          >
            + Bloquear horário
          </button>
        </div>
      </header>

      {/* Controles */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-cream-200 bg-white p-3 shadow-sm">
        <div className="flex rounded-full bg-cream-100 p-1">
          {(
            [
              ["dia", "Dia"],
              ["semana", "Semana"],
              ["mes", "Mês"],
              ["lista", "Lista"],
            ] as [View, string][]
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                view === v
                  ? "bg-white text-ink-900 shadow-sm"
                  : "text-ink-500 hover:text-ink-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {view !== "lista" && (
            <>
              <button
                type="button"
                onClick={() => shift(-1)}
                aria-label="Período anterior"
                className="rounded-full border border-cream-200 bg-white p-2 text-ink-700 hover:border-blush-300"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M15 6l-6 6 6 6" /></svg>
              </button>
              <span className="min-w-40 text-center font-serif text-lg font-semibold text-ink-900">
                {view === "mes"
                  ? new Date(`${cursor}T12:00:00`).toLocaleDateString("pt-BR", {
                      month: "long",
                      year: "numeric",
                    })
                  : view === "semana"
                    ? `Semana de ${formatDateBR(range.from).short}`
                    : formatDateBR(cursor).short}
              </span>
              <button
                type="button"
                onClick={() => shift(1)}
                aria-label="Próximo período"
                className="rounded-full border border-cream-200 bg-white p-2 text-ink-700 hover:border-blush-300"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 6l6 6-6 6" /></svg>
              </button>
              <button
                type="button"
                onClick={() => setCursor(todayStr())}
                className="rounded-full bg-blush-100 px-4 py-1.5 text-sm font-semibold text-blush-700 transition hover:bg-blush-200"
              >
                Hoje
              </button>
            </>
          )}
          {view === "lista" && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-full border border-cream-200 bg-white px-4 py-2 text-sm font-semibold text-ink-800"
            >
              <option value="">Todos os status</option>
              <option value="pendente">Pendentes</option>
              <option value="confirmado">Confirmados</option>
              <option value="concluido">Concluídos</option>
              <option value="cancelado">Cancelados</option>
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-3 rounded-3xl border border-cream-200 bg-white p-8 text-sm text-ink-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-blush-400 border-t-transparent" />
          Carregando…
        </div>
      ) : (
        <>
          {/* ===================== VISÃO DIA ===================== */}
          {view === "dia" && (
            <DayView
              day={cursor}
              appts={byDay(cursor)}
              blocks={blocks.filter((b) => b.date === cursor)}
              onStatus={patchStatus}
              onRemoveAppt={removeAppt}
              onRemoveBlock={removeBlock}
            />
          )}

          {/* ===================== VISÃO SEMANA ===================== */}
          {view === "semana" && (
            <div className="grid gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {Array.from({ length: 7 }, (_, i) => {
                const day = addDays(range.from, i);
                const items = byDay(day);
                const closed = !workDays.includes(
                  new Date(`${day}T12:00:00`).getDay()
                );
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      setCursor(day);
                      setView("dia");
                    }}
                    className={`min-h-40 rounded-2xl border p-2.5 text-left transition hover:border-blush-400 ${
                      day === todayStr()
                        ? "border-blush-500 bg-blush-50"
                        : "border-cream-200 bg-white"
                    }`}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wide text-ink-400">
                      {WEEKDAYS_SHORT[new Date(`${day}T12:00:00`).getDay()]}{" "}
                      {Number(day.slice(8))}
                    </p>
                    <div className="mt-2 space-y-1.5">
                      {closed && (
                        <span className="block rounded-lg bg-cream-100 px-2 py-1 text-[10px] font-semibold text-ink-400">
                          Fechado
                        </span>
                      )}
                      {items.slice(0, 4).map((a) => (
                        <span
                          key={a.id}
                          className={`block rounded-lg px-2 py-1 text-[10px] font-semibold ${
                            a.status === "cancelado"
                              ? "bg-cream-100 text-ink-400 line-through"
                              : a.status === "pendente"
                                ? "bg-gold-200/50 text-gold-600"
                                : "bg-blush-100 text-blush-700"
                          }`}
                        >
                          {a.startTime} {a.name.split(" ")[0]}
                        </span>
                      ))}
                      {items.length > 4 && (
                        <span className="block px-1 text-[10px] font-bold text-ink-400">
                          +{items.length - 4}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* ===================== VISÃO MÊS ===================== */}
          {view === "mes" && (
            <MonthView
              cursor={cursor}
              appts={appts}
              blocks={blocks}
              workDays={workDays}
              activeCount={activeCount}
              onPickDay={(d) => {
                setCursor(d);
                setView("dia");
              }}
            />
          )}

          {/* ===================== VISÃO LISTA ===================== */}
          {view === "lista" && (
            <div className="overflow-x-auto rounded-3xl border border-cream-200 bg-white shadow-sm">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-cream-200 text-left text-[11px] font-bold uppercase tracking-wide text-ink-400">
                    <th className="px-5 py-3">Data</th>
                    <th className="px-3 py-3">Horário</th>
                    <th className="px-3 py-3">Cliente</th>
                    <th className="px-3 py-3">Serviço</th>
                    <th className="px-3 py-3">Origem</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100">
                  {appts.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-ink-500">
                        Nenhum agendamento encontrado.
                      </td>
                    </tr>
                  )}
                  {appts.map((a) => (
                    <tr key={a.id} className="hover:bg-cream-50">
                      <td className="px-5 py-3 font-semibold text-ink-800">
                        {formatDateBR(a.date).iso}
                      </td>
                      <td className="px-3 py-3 text-ink-500">
                        {a.startTime}–{a.endTime}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-ink-900">{a.name}</p>
                        <p className="text-xs text-ink-400">{a.phone}</p>
                      </td>
                      <td className="px-3 py-3 text-ink-500">
                        {a.serviceName}
                      </td>
                      <td className="px-3 py-3">
                        <SourceBadge source={a.source} />
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-1.5">
                          {a.status === "pendente" && (
                            <ActionBtn
                              label="Confirmar"
                              cls="bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                              onClick={() => patchStatus(a.id, "confirmado")}
                            />
                          )}
                          {(a.status === "pendente" ||
                            a.status === "confirmado") && (
                            <>
                              <ActionBtn
                                label="Concluir"
                                cls="bg-cream-200 text-ink-700 hover:bg-cream-300"
                                onClick={() => patchStatus(a.id, "concluido")}
                              />
                              <ActionBtn
                                label="Cancelar"
                                cls="bg-red-100 text-red-600 hover:bg-red-200"
                                onClick={() => patchStatus(a.id, "cancelado")}
                              />
                            </>
                          )}
                          <ActionBtn
                            label="Excluir"
                            cls="bg-cream-100 text-ink-400 hover:bg-red-100 hover:text-red-600"
                            onClick={() => removeAppt(a.id)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {showNewAppt && (
        <NewApptForm
          services={services}
          onClose={() => setShowNewAppt(false)}
          onSaved={() => {
            setShowNewAppt(false);
            void load();
          }}
        />
      )}
      {showNewBlock && (
        <NewBlockForm
          defaultDate={view === "dia" ? cursor : todayStr()}
          onClose={() => setShowNewBlock(false)}
          onSaved={() => {
            setShowNewBlock(false);
            void load();
          }}
        />
      )}
    </div>
  );
}

/* ---------------------------- Subcomponentes ---------------------------- */

function ActionBtn({
  label,
  cls,
  onClick,
}: {
  label: string;
  cls: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${cls}`}
    >
      {label}
    </button>
  );
}

function DayView({
  day,
  appts,
  blocks,
  onStatus,
  onRemoveAppt,
  onRemoveBlock,
}: {
  day: string;
  appts: Appt[];
  blocks: Block[];
  onStatus: (id: number, s: string) => void;
  onRemoveAppt: (id: number) => void;
  onRemoveBlock: (id: number) => void;
}) {
  const f = formatDateBR(day);
  return (
    <div className="space-y-3">
      <p className="font-serif text-lg font-semibold text-ink-900">
        {f.weekday}, {f.day} de {f.month} de {f.year}
      </p>
      {appts.length === 0 && blocks.length === 0 && (
        <p className="rounded-3xl border border-dashed border-cream-300 bg-white p-10 text-center text-sm text-ink-500">
          Dia livre — nenhum atendimento agendado.
        </p>
      )}
      {blocks.map((b) => (
        <div
          key={b.id}
          className="flex items-center justify-between gap-3 rounded-2xl border border-gold-300/60 bg-[repeating-linear-gradient(45deg,#fbf3ee,#fbf3ee_10px,#f7e6dc_10px,#f7e6dc_20px)] p-4"
        >
          <div>
            <p className="text-sm font-bold text-ink-900">
              Horário bloqueado · {b.startTime}–{b.endTime}
            </p>
            <p className="text-xs text-ink-500">
              {b.reason || "Bloqueio manual"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRemoveBlock(b.id)}
            className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-ink-500 shadow-sm transition hover:text-red-600"
          >
            Desbloquear
          </button>
        </div>
      ))}
      {appts.map((a) => (
        <div
          key={a.id}
          className={`rounded-2xl border bg-white p-4 shadow-sm ${
            a.status === "cancelado"
              ? "border-cream-200 opacity-70"
              : "border-cream-200"
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl bg-blush-100 leading-tight">
                <span className="text-base font-bold text-blush-700">
                  {a.startTime}
                </span>
                <span className="text-[10px] font-semibold text-blush-500">
                  até {a.endTime}
                </span>
              </div>
              <div>
                <p
                  className={`font-serif text-lg font-semibold text-ink-900 ${
                    a.status === "cancelado" ? "line-through" : ""
                  }`}
                >
                  {a.name}
                </p>
                <p className="text-xs text-ink-500">
                  {a.serviceName} · {a.phone}
                </p>
                {a.notes && (
                  <p className="mt-1 text-xs italic text-ink-400">
                    “{a.notes}”
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <SourceBadge source={a.source} />
              <StatusBadge status={a.status} />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap justify-end gap-1.5 border-t border-cream-100 pt-3">
            {a.status === "pendente" && (
              <ActionBtn
                label="Confirmar"
                cls="bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                onClick={() => onStatus(a.id, "confirmado")}
              />
            )}
            {(a.status === "pendente" || a.status === "confirmado") && (
              <>
                <ActionBtn
                  label="Concluir"
                  cls="bg-cream-200 text-ink-700 hover:bg-cream-300"
                  onClick={() => onStatus(a.id, "concluido")}
                />
                <ActionBtn
                  label="Cancelar"
                  cls="bg-red-100 text-red-600 hover:bg-red-200"
                  onClick={() => onStatus(a.id, "cancelado")}
                />
              </>
            )}
            <ActionBtn
              label="Excluir"
              cls="bg-cream-100 text-ink-400 hover:bg-red-100 hover:text-red-600"
              onClick={() => onRemoveAppt(a.id)}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function MonthView({
  cursor,
  appts,
  blocks,
  workDays,
  activeCount,
  onPickDay,
}: {
  cursor: string;
  appts: Appt[];
  blocks: Block[];
  workDays: number[];
  activeCount: (day: string) => number;
  onPickDay: (day: string) => void;
}) {
  const d = new Date(`${cursor}T12:00:00`);
  const year = d.getFullYear();
  const month = d.getMonth();
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = first.getDay();
  const today = todayStr();

  const cells: (string | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) =>
      toISO(new Date(year, month, i + 1))
    ),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const blockedDays = new Set(blocks.map((b) => b.date));

  return (
    <div className="overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-sm">
      <div className="grid grid-cols-7 border-b border-cream-200 bg-cream-100/60">
        {WEEKDAYS_SHORT.map((w) => (
          <div
            key={w}
            className="px-2 py-2.5 text-center text-[11px] font-bold uppercase tracking-wide text-ink-400"
          >
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((day, i) => {
          if (!day)
            return (
              <div key={i} className="aspect-square border-b border-r border-cream-100 bg-cream-50/50" />
            );
          const count = activeCount(day);
          const dow = new Date(`${day}T12:00:00`).getDay();
          const closed = !workDays.includes(dow);
          const dayBlocks = blocks.filter((b) => b.date === day);
          const dayAppts = appts.filter(
            (a) => a.date === day && a.status !== "cancelado"
          );
          return (
            <button
              key={i}
              type="button"
              onClick={() => onPickDay(day)}
              className={`relative aspect-square border-b border-r border-cream-100 p-1.5 text-left transition hover:bg-blush-50 sm:p-2 ${
                day === today ? "bg-blush-50" : ""
              } ${closed ? "bg-cream-100/40" : ""}`}
            >
              <span
                className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                  day === today
                    ? "bg-blush-600 text-white"
                    : "text-ink-700"
                }`}
              >
                {Number(day.slice(8))}
              </span>
              {dayBlocks.length > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-gold-500" title="Bloqueio" />
              )}
              {blockedDays.has(day) && dayBlocks.length === 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-gold-500" />
              )}
              <div className="mt-0.5 hidden space-y-0.5 sm:block">
                {dayAppts.slice(0, 2).map((a) => (
                  <span
                    key={a.id}
                    className="block truncate rounded bg-blush-100 px-1 py-px text-[9px] font-semibold text-blush-700"
                  >
                    {a.startTime} {a.name.split(" ")[0]}
                  </span>
                ))}
                {count > 2 && (
                  <span className="block text-[9px] font-bold text-ink-400">
                    +{count - 2}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-bold text-blush-600 sm:hidden">
                {count > 0 ? `${count} ag.` : ""}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function NewApptForm({
  services,
  onClose,
  onSaved,
}: {
  services: Service[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? 0);
  const [date, setDate] = useState(todayStr());
  const [time, setTime] = useState("");
  const [status, setStatus] = useState("confirmado");
  const [source, setSource] = useState("manual");
  const [notes, setNotes] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSlots([]);
    if (!serviceId || !date) return;
    fetch(`/api/slots?date=${date}&serviceId=${serviceId}`)
      .then(async (r) => {
        if (r.ok) {
          const d = await r.json();
          setSlots(d.all ?? []);
          setTime("");
        }
      })
      .catch(() => {});
  }, [serviceId, date]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId,
          date,
          startTime: time,
          name,
          phone,
          notes,
          status,
          source,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Erro ao salvar.");
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar.");
      setSaving(false);
    }
  };

  return (
    <ModalShell title="Novo agendamento" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3.5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Nome da cliente *">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
              placeholder="Maria Silva"
            />
          </Field>
          <Field label="Telefone / WhatsApp *">
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputCls}
              placeholder="(11) 98765-4321"
            />
          </Field>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Serviço *">
            <select
              value={serviceId}
              onChange={(e) => setServiceId(Number(e.target.value))}
              className={inputCls}
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Data *">
            <input
              required
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputCls}
            />
          </Field>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-3">
          <Field label="Horário *">
            <select
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className={inputCls}
            >
              <option value="">Selecione…</option>
              {slots.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={inputCls}
            >
              <option value="confirmado">Confirmado</option>
              <option value="pendente">Pendente</option>
            </select>
          </Field>
          <Field label="Origem">
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className={inputCls}
            >
              <option value="manual">Manual</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="site">Site</option>
            </select>
          </Field>
        </div>
        <Field label="Observações">
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={`${inputCls} resize-none`}
            placeholder="Anotações do atendimento…"
          />
        </Field>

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
            {saving ? "Salvando…" : "Salvar agendamento"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function NewBlockForm({
  defaultDate,
  onClose,
  onSaved,
}: {
  defaultDate: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [date, setDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("10:00");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, startTime, endTime, reason }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Erro ao bloquear.");
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao bloquear.");
      setSaving(false);
    }
  };

  return (
    <ModalShell title="Bloquear horário" onClose={onClose} narrow>
      <form onSubmit={submit} className="space-y-3.5">
        <Field label="Data *">
          <input
            required
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputCls}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3.5">
          <Field label="Início *">
            <input
              required
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Fim *">
            <input
              required
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className={inputCls}
            />
          </Field>
        </div>
        <Field label="Motivo">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={inputCls}
            placeholder="Ex.: folga, feriado, compromisso…"
          />
        </Field>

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
            {saving ? "Bloqueando…" : "Bloquear"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function ModalShell({
  title,
  onClose,
  children,
  narrow = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  narrow?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-ink-900/50 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-cream-50 p-6 shadow-2xl animate-fade-up sm:rounded-3xl ${
          narrow ? "max-w-md" : "max-w-2xl"
        }`}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-ink-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-full p-2 text-ink-500 hover:bg-cream-200"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-cream-200 bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-200";

