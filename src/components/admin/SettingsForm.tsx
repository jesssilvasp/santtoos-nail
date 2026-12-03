"use client";

import { useState } from "react";
import type { SettingsRow } from "@/db/schema";

const DAYS = [
  { value: 0, label: "Dom" },
  { value: 1, label: "Seg" },
  { value: 2, label: "Ter" },
  { value: 3, label: "Qua" },
  { value: 4, label: "Qui" },
  { value: 5, label: "Sex" },
  { value: 6, label: "Sáb" },
];

export default function SettingsForm({ initial }: { initial: SettingsRow }) {
  const [form, setForm] = useState(() => ({
    storeName: initial.storeName,
    tagline: initial.tagline,
    aboutTitle: initial.aboutTitle,
    aboutText: initial.aboutText,
    whatsapp: initial.whatsapp,
    phone: initial.phone,
    address: initial.address,
    mapQuery: initial.mapQuery,
    instagram: initial.instagram,
    openTime: initial.openTime,
    closeTime: initial.closeTime,
    workDays: initial.workDays,
    slotInterval: String(initial.slotInterval),
    bufferMinutes: String(initial.bufferMinutes),
    minAdvanceMinutes: String(initial.minAdvanceMinutes),
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const set = (k: keyof typeof form) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };

  const toggleDay = (d: number) => {
    setSaved(false);
    setForm((f) => {
      const days = f.workDays
        .split(",")
        .map((x) => Number(x.trim()))
        .filter((n) => !Number.isNaN(n));
      const next = days.includes(d)
        ? days.filter((x) => x !== d)
        : [...days, d].sort();
      return { ...f, workDays: next.join(",") };
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          slotInterval: Number(form.slotInterval) || 30,
          bufferMinutes: Number(form.bufferMinutes) || 0,
          minAdvanceMinutes: Number(form.minAdvanceMinutes) || 0,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Erro ao salvar.");
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  const input =
    "w-full rounded-xl border border-cream-200 bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-200";
  const label =
    "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500";

  return (
    <form onSubmit={submit} className="space-y-6">
      {/* Identidade */}
      <Card title="Identidade do espaço">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome do estabelecimento">
            <input value={form.storeName} onChange={set("storeName")} className={input} />
          </Field>
          <Field label="Slogan / tagline">
            <input value={form.tagline} onChange={set("tagline")} className={input} />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Título da seção “Sobre”">
            <input value={form.aboutTitle} onChange={set("aboutTitle")} className={input} />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Texto da seção “Sobre”">
            <textarea
              rows={4}
              value={form.aboutText}
              onChange={set("aboutText")}
              className={`${input} resize-none`}
            />
          </Field>
        </div>
      </Card>

      {/* Contato */}
      <Card title="Contato & redes sociais">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="WhatsApp (com DDI, só dígitos)">
            <input
              value={form.whatsapp}
              onChange={set("whatsapp")}
              placeholder="5511999990000"
              className={input}
            />
          </Field>
          <Field label="Telefone exibido">
            <input value={form.phone} onChange={set("phone")} placeholder="(11) 99999-0000" className={input} />
          </Field>
          <Field label="Instagram (sem @)">
            <input value={form.instagram} onChange={set("instagram")} className={input} />
          </Field>
          <Field label="Endereço">
            <input value={form.address} onChange={set("address")} className={input} />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Consulta do mapa (usado no Google Maps)">
            <input value={form.mapQuery} onChange={set("mapQuery")} className={input} />
          </Field>
        </div>
      </Card>

      {/* Agenda */}
      <Card title="Horários & regras de agenda">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Abre às">
            <input type="time" value={form.openTime} onChange={set("openTime")} className={input} />
          </Field>
          <Field label="Fecha às">
            <input type="time" value={form.closeTime} onChange={set("closeTime")} className={input} />
          </Field>
          <Field label="Intervalo entre horários (min)">
            <input
              type="number"
              min={5}
              step={5}
              value={form.slotInterval}
              onChange={set("slotInterval")}
              className={input}
            />
          </Field>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Tempo de preparação entre atendimentos (min)">
            <input
              type="number"
              min={0}
              step={5}
              value={form.bufferMinutes}
              onChange={set("bufferMinutes")}
              className={input}
            />
          </Field>
          <Field label="Antecedência mínima p/ agendar hoje (min)">
            <input
              type="number"
              min={0}
              step={15}
              value={form.minAdvanceMinutes}
              onChange={set("minAdvanceMinutes")}
              className={input}
            />
          </Field>
        </div>
        <div className="mt-4">
          <span className={label}>Dias de atendimento (dias em branco = folga)</span>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d) => {
              const on = form.workDays
                .split(",")
                .map((x) => Number(x.trim()))
                .includes(d.value);
              return (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => toggleDay(d.value)}
                  className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                    on
                      ? "bg-ink-900 text-cream-50"
                      : "bg-cream-200 text-ink-500 hover:bg-cream-300"
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {error && (
        <p className="rounded-xl border border-blush-200 bg-blush-50 p-3 text-sm text-blush-700">
          {error}
        </p>
      )}

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-ink-900 px-8 py-3.5 text-sm font-bold text-cream-50 transition hover:bg-blush-700 disabled:opacity-60"
        >
          {saving ? "Salvando…" : "Salvar configurações"}
        </button>
        {saved && (
          <span className="text-sm font-semibold text-emerald-600 animate-fade-in">
            ✓ Configurações salvas
          </span>
        )}
      </div>
    </form>
  );
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-cream-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 font-serif text-xl font-semibold text-ink-900">
        {title}
      </h2>
      {children}
    </section>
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

