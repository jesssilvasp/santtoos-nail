"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  brl,
  durationLabel,
  addDaysStr,
  formatDateBR,
  WEEKDAYS_SHORT,
} from "@/lib/format";
import { waLink, bookingMessage, cancelMessage } from "@/lib/whatsapp";

/* ------------------------------------------------------------------ */
/* Tipos compartilhados                                                */
/* ------------------------------------------------------------------ */
export interface BookService {
  id: number;
  name: string;
  duration: number;
  priceCents: number;
  priceNote: string;
}

export interface BookSettings {
  storeName: string;
  tagline: string;
  whatsapp: string;
  workDays: string;
  openTime: string;
  closeTime: string;
}

export const OPEN_BOOKING_EVENT = "sn:open-booking";

export function openBooking(serviceId?: number) {
  window.dispatchEvent(
    new CustomEvent(OPEN_BOOKING_EVENT, { detail: serviceId ?? null })
  );
}

/* ------------------------------------------------------------------ */
/* Botão de agendamento (dispara o modal)                              */
/* ------------------------------------------------------------------ */
export function BookButton({
  serviceId,
  label = "Agendar pelo Site",
  variant = "primary",
  className = "",
}: {
  serviceId?: number;
  label?: string;
  variant?: "primary" | "outline" | "light";
  className?: string;
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/60";
  const variants: Record<string, string> = {
    primary:
      "bg-ink-900 text-cream-50 hover:bg-blush-700 shadow-md shadow-ink-900/15 px-6 py-3.5 text-sm",
    outline:
      "border border-ink-900/25 text-ink-900 hover:border-ink-900 hover:bg-ink-900 hover:text-cream-50 px-6 py-3.5 text-sm",
    light:
      "bg-cream-50 text-ink-900 hover:bg-gold-200 px-6 py-3.5 text-sm",
  };
  return (
    <button
      type="button"
      onClick={() => openBooking(serviceId)}
      className={`${base} ${variants[variant]} ${className}`}
    >
      {label}
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Modal de agendamento em etapas                                      */
/* ------------------------------------------------------------------ */
interface BookedInfo {
  name: string;
  serviceName: string;
  date: string;
  time: string;
}

export default function BookingModal({
  services,
  settings,
}: {
  services: BookService[];
  settings: BookSettings;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [serviceId, setServiceId] = useState<number | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<{
    all: string[];
    free: string[];
  } | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [time, setTime] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [booked, setBooked] = useState<BookedInfo | null>(null);
  const [showAgain, setShowAgain] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const workDays = useMemo(
    () =>
      settings.workDays
        .split(",")
        .map((x) => Number(x.trim()))
        .filter((n) => !Number.isNaN(n)),
    [settings.workDays]
  );

  const days = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 21 }, (_, i) => {
      const ds = addDaysStr(base, i);
      const d = new Date(`${ds}T12:00:00`);
      return {
        ds,
        dow: d.getDay(),
        workday: workDays.includes(d.getDay()),
        isToday: i === 0,
        isTomorrow: i === 1,
      };
    });
  }, [workDays]);

  const service = useMemo(
    () => services.find((s) => s.id === serviceId) ?? null,
    [services, serviceId]
  );

  const resetAll = useCallback(
    (presetService?: number | null) => {
      const sid = presetService ?? null;
      setStep(sid ? 2 : 1);
      setServiceId(services.some((s) => s.id === sid) ? sid : null);
      setDate(null);
      setSlots(null);
      setSlotsError("");
      setTime("");
      setName("");
      setPhone("");
      setNotes("");
      setSubmitting(false);
      setSubmitError("");
      setBooked(null);
    },
    [services]
  );

  /* Abre o modal via evento global */
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as number | null;
      resetAll(detail);
      setOpen(true);
    };
    window.addEventListener(OPEN_BOOKING_EVENT, handler);
    return () => window.removeEventListener(OPEN_BOOKING_EVENT, handler);
  }, [resetAll]);

  /* Trava o scroll e fecha com ESC */
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  /* Rola para o topo do modal a cada mudança de etapa */
  useEffect(() => {
    topRef.current?.scrollTo({ top: 0 });
  }, [step, open]);

  const loadSlots = useCallback(
    async (d: string, svcId: number) => {
      setSlotsLoading(true);
      setSlotsError("");
      setSlots(null);
      setTime("");
      try {
        const res = await fetch(`/api/slots?date=${d}&serviceId=${svcId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Erro ao carregar horários.");
        setSlots({ all: data.all, free: data.free });
        if (data.free.length === 0) {
          setSlotsError(
            "Não há horários livres nesta data. Escolha outro dia, por favor."
          );
        }
      } catch (err) {
        setSlotsError(
          err instanceof Error ? err.message : "Erro ao carregar horários."
        );
      } finally {
        setSlotsLoading(false);
      }
    },
    []
  );

  const pickDate = (ds: string) => {
    if (!serviceId) return;
    setDate(ds);
    setStep(3);
    void loadSlots(ds, serviceId);
  };

  const confirm = async () => {
    if (!service || !date || !time) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: service.id,
          date,
          startTime: time,
          name,
          phone,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Não foi possível agendar.");

      setBooked({
        name: name.trim(),
        serviceName: service.name,
        date,
        time,
      });
      setStep(4);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro inesperado.";
      setSubmitError(msg);
      if (
        msg.toLowerCase().includes("reservado") &&
        service &&
        date
      ) {
        // horário foi tomado: volta para a etapa de horário e recarrega
        setStep(3);
        void loadSlots(date, service.id);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const dateLabel = (ds: string) => {
    const f = formatDateBR(ds);
    return `${f.weekday}, ${f.iso}`;
  };

  if (!open) return null;

  const waConfirm = booked
    ? waLink(
        settings.whatsapp,
        bookingMessage(
          booked.name,
          booked.serviceName,
          dateLabel(booked.date),
          booked.time
        )
      )
    : "#";
  const waCancel = booked
    ? waLink(
        settings.whatsapp,
        cancelMessage(
          booked.name,
          booked.serviceName,
          dateLabel(booked.date),
          booked.time
        )
      )
    : "#";

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-ink-900/60 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Agendar horário"
    >
      <div className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-cream-50 shadow-2xl animate-fade-up sm:rounded-3xl">
        {/* Cabeçalho */}
        <div className="flex items-start justify-between border-b border-cream-200 bg-cream-100/70 px-6 py-4 sm:px-8">
          <div>
            <p className="font-script text-2xl text-blush-600">
              {settings.storeName}
            </p>
            <h2 className="font-serif text-xl font-semibold text-ink-900">
              {booked ? "Agendamento confirmado" : "Agende seu horário"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Fechar"
            className="rounded-full p-2 text-ink-500 transition hover:bg-cream-200 hover:text-ink-900"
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
        </div>

        {/* Indicador de etapas */}
        {!booked && (
          <div className="flex items-center gap-2 px-6 pt-4 sm:px-8">
            {["Serviço", "Data", "Horário", "Dados"].map((label, i) => (
              <div key={label} className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold transition ${
                    step >= i + 1
                      ? "bg-blush-600 text-white"
                      : "bg-cream-200 text-ink-400"
                  }`}
                >
                  {step > i + 1 ? (
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    >
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </span>
                <span
                  className={`hidden text-xs font-semibold sm:block ${
                    step >= i + 1 ? "text-ink-900" : "text-ink-400"
                  }`}
                >
                  {label}
                </span>
                {i < 3 && <span className="h-px w-4 bg-cream-300 sm:w-8" />}
              </div>
            ))}
          </div>
        )}

        {/* Corpo */}
        <div
          ref={topRef}
          className="flex-1 overflow-y-auto px-6 py-5 sm:px-8"
        >
          {/* ---------------- ETAPA 1: SERVIÇO ---------------- */}
          {step === 1 && (
            <div className="space-y-3">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-blush-600">
                01 · Escolha o serviço
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {services.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setServiceId(s.id);
                      setStep(2);
                    }}
                    className={`group rounded-2xl border p-4 text-left transition ${
                      serviceId === s.id
                        ? "border-blush-500 bg-blush-50"
                        : "border-cream-200 bg-white hover:border-blush-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-lg font-semibold text-ink-900">
                        {s.name}
                      </span>
                      <svg
                        className="h-5 w-5 shrink-0 text-blush-400 transition group-hover:translate-x-0.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      >
                        <path d="M9 6l6 6-6 6" />
                      </svg>
                    </div>
                    <p className="mt-1 text-xs text-ink-500">
                      {durationLabel(s.duration)}
                      {s.priceNote ? ` · ${s.priceNote}` : ""}
                    </p>
                    <p className="mt-2 text-sm font-bold text-blush-700">
                      {brl(s.priceCents)}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ---------------- ETAPA 2: DATA ---------------- */}
          {step === 2 && service && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-blush-600">
                  02 · Escolha o dia
                </p>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-ink-500 underline-offset-2 hover:underline"
                >
                  ← trocar serviço
                </button>
              </div>
              <p className="text-sm text-ink-500">
                Atendimento:{" "}
                <strong className="text-ink-900">
                  {settings.openTime} às {settings.closeTime}
                </strong>{" "}
                · {service.name} ({durationLabel(service.duration)})
              </p>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {days.map((d) => (
                  <button
                    key={d.ds}
                    type="button"
                    disabled={!d.workday}
                    onClick={() => pickDate(d.ds)}
                    className={`flex flex-col items-center rounded-xl border py-2.5 transition ${
                      date === d.ds
                        ? "border-blush-600 bg-blush-600 text-white"
                        : d.workday
                          ? "border-cream-200 bg-white text-ink-900 hover:border-blush-400"
                          : "cursor-not-allowed border-cream-100 bg-cream-100 text-ink-400/50"
                    }`}
                  >
                    <span className="text-[11px] font-medium uppercase tracking-wide">
                      {WEEKDAYS_SHORT[d.dow]}
                    </span>
                    <span className="text-lg font-bold leading-tight">
                      {Number(d.ds.slice(8))}
                    </span>
                    <span className="text-[10px]">
                      {d.isToday ? "hoje" : d.isTomorrow ? "amanhã" : d.ds.slice(5, 7)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ---------------- ETAPA 3: HORÁRIO ---------------- */}
          {step === 3 && service && date && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-blush-600">
                  03 · Escolha o horário
                </p>
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs font-semibold text-ink-500 underline-offset-2 hover:underline"
                  >
                    ← trocar dia
                  </button>
                </div>
              </div>
              <p className="text-sm text-ink-500">
                <strong className="text-ink-900">{dateLabel(date)}</strong> ·{" "}
                {service.name}
              </p>

              {slotsLoading && (
                <div className="flex items-center gap-3 rounded-xl bg-cream-100 p-4 text-sm text-ink-500">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-blush-400 border-t-transparent" />
                  Consultando a agenda…
                </div>
              )}

              {slotsError && !slotsLoading && (
                <div className="rounded-xl border border-blush-200 bg-blush-50 p-4 text-sm text-blush-700">
                  {slotsError}
                </div>
              )}

              {slots && slots.all.length > 0 && (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slots.all.map((t) => {
                    const isFree = slots.free.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        disabled={!isFree}
                        onClick={() => {
                          setTime(t);
                          setStep(4);
                        }}
                        className={`rounded-xl border py-2.5 text-sm font-semibold transition ${
                          time === t
                            ? "border-blush-600 bg-blush-600 text-white"
                            : isFree
                              ? "border-cream-200 bg-white text-ink-900 hover:border-blush-400 hover:bg-blush-50"
                              : "cursor-not-allowed border-cream-100 bg-cream-100 text-ink-400/50 line-through"
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              )}
              {slots && slots.all.length === 0 && !slotsLoading && (
                <p className="rounded-xl bg-cream-100 p-4 text-sm text-ink-500">
                  A duração deste serviço não comporta o expediente desta data.
                  Escolha outro dia.
                </p>
              )}
              <p className="text-xs text-ink-400">
                Horários riscados já foram reservados.
              </p>
            </div>
          )}

          {/* ---------------- ETAPA 4: DADOS ---------------- */}
          {step === 4 && service && date && time && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-blush-600">
                  04 · Seus dados
                </p>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="text-xs font-semibold text-ink-500 underline-offset-2 hover:underline"
                >
                  ← trocar horário
                </button>
              </div>

              {/* Resumo */}
              <div className="rounded-2xl border border-gold-300/60 bg-white p-4">
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-500">Serviço</dt>
                    <dd className="font-semibold text-ink-900">
                      {service.name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-500">Data</dt>
                    <dd className="font-semibold text-ink-900">
                      {dateLabel(date)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-500">Horário</dt>
                    <dd className="font-semibold text-ink-900">
                      {time} · {durationLabel(service.duration)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-cream-200 pt-1.5">
                    <dt className="text-ink-500">Valor</dt>
                    <dd className="font-bold text-blush-700">
                      {brl(service.priceCents)}
                      {service.priceNote ? ` ${service.priceNote}` : ""}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
                    Nome completo *
                  </span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome"
                    autoComplete="name"
                    className="w-full rounded-xl border border-cream-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none transition placeholder:text-ink-400/60 focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
                    WhatsApp / Telefone *
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(11) 98765-4321"
                    autoComplete="tel"
                    className="w-full rounded-xl border border-cream-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none transition placeholder:text-ink-400/60 focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
                  />
                </label>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
                  Observações (opcional)
                </span>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Cor preferida, alergias, referências…"
                  className="w-full resize-none rounded-xl border border-cream-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none transition placeholder:text-ink-400/60 focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
                />
              </label>

              {submitError && (
                <p className="rounded-xl border border-blush-200 bg-blush-50 p-3 text-sm text-blush-700">
                  {submitError}
                </p>
              )}
            </div>
          )}

          {/* ---------------- ETAPA 4: CONFIRMAÇÃO ---------------- */}
          {step === 4 && booked && (
            <div className="space-y-5 py-2 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gold-200/60">
                <svg
                  className="h-8 w-8 text-blush-700"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <h3 className="font-serif text-2xl font-semibold text-ink-900">
                  Horário reservado, {booked.name.split(" ")[0]}!
                </h3>
                <p className="mt-2 text-sm text-ink-500">
                  Seu agendamento foi registrado no nosso sistema. Envie a
                  confirmação pelo WhatsApp para garantir o atendimento:
                </p>
              </div>

              <div className="mx-auto max-w-sm rounded-2xl border border-cream-200 bg-white p-4 text-left">
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-500">Serviço</dt>
                    <dd className="font-semibold">{booked.serviceName}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-500">Data</dt>
                    <dd className="font-semibold">{dateLabel(booked.date)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-500">Horário</dt>
                    <dd className="font-semibold">{booked.time}</dd>
                  </div>
                </dl>
              </div>

              <div className="mx-auto max-w-sm space-y-2.5">
                <a
                  href={waConfirm}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-wa-500 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-wa-600"
                >
                  <svg className="h-5 w-5" viewBox="0 0 32 32" fill="currentColor">
                    <path d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.26.6 4.46 1.73 6.4L3.2 28.8l6.58-1.69a12.74 12.74 0 0 0 6.22 1.6h.01c7.06 0 12.79-5.74 12.79-12.8 0-3.42-1.33-6.63-3.75-9.05a12.72 12.72 0 0 0-9.05-3.66zm5.83 15.4c-.32-.16-1.89-.93-2.19-1.04-.29-.1-.5-.16-.72.16-.21.32-.82 1.04-1 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.6-1.9-1.78-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.1-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66 0 1.57 1.14 3.09 1.3 3.3.16.21 2.25 3.44 5.45 4.82.76.33 1.36.53 1.82.67.77.25 1.46.21 2.01.13.61-.09 1.89-.77 2.16-1.52.27-.75.27-1.38.19-1.52-.08-.13-.29-.21-.61-.37z" />
                  </svg>
                  Confirmar pelo WhatsApp
                </a>
                <a
                  href={waCancel}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full rounded-full border border-cream-200 bg-white px-6 py-3 text-center text-xs font-semibold text-ink-500 transition hover:border-blush-300 hover:text-blush-700"
                >
                  Precisa cancelar ou reagendar? Fale conosco
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Rodapé do modal */}
        <div className="border-t border-cream-200 bg-cream-100/60 px-6 py-4 sm:px-8">
          {step === 4 && !booked ? (
            <button
              type="button"
              onClick={confirm}
              disabled={submitting || name.trim().length < 3}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-blush-600 px-6 py-4 text-sm font-bold text-white transition hover:bg-blush-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/70 border-t-transparent" />
                  Reservando…
                </>
              ) : (
                "Confirmar agendamento"
              )}
            </button>
          ) : step === 4 && booked ? (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  resetAll(null);
                  setOpen(false);
                }}
                className="flex-1 rounded-full border border-ink-900/20 px-6 py-3.5 text-sm font-semibold text-ink-900 transition hover:bg-cream-200"
              >
                Concluir
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAll(null);
                  setOpen(true);
                }}
                className="flex-1 rounded-full bg-ink-900 px-6 py-3.5 text-sm font-semibold text-cream-50 transition hover:bg-blush-700"
              >
                Novo agendamento
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

