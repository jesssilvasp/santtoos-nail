/* Regras de disponibilidade de horários — única fonte de verdade,
   usada pelo site (público) e pelo backend (validação final). */

import type { SettingsRow } from "@/db/schema";
import { todayStr } from "./format";

export const toMin = (hhmm: string): number => {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

export const toHHMM = (min: number): string =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(
    min % 60
  ).padStart(2, "0")}`;

export const parseDateStr = (s: string) => new Date(`${s}T12:00:00`);

export const isWorkday = (
  s: SettingsRow,
  dateStr: string
): boolean => {
  const days = s.workDays
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .map(Number);
  return days.includes(parseDateStr(dateStr).getDay());
};

/* Todos os horários de início possíveis para um serviço na agenda */
export const allSlotStarts = (
  s: SettingsRow,
  duration: number
): string[] => {
  const open = toMin(s.openTime);
  const close = toMin(s.closeTime);
  const out: string[] = [];
  if (s.slotInterval <= 0) return out;
  for (let t = open; t + duration <= close; t += s.slotInterval) {
    out.push(toHHMM(t));
  }
  return out;
};

export const overlaps = (
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
) => aStart < bEnd && bStart < aEnd;

export interface BusyRange {
  start: string;
  end: string;
}

/* Converte agendamentos (status ativo) + bloqueios em faixas ocupadas,
   aplicando o tempo de preparação (buffer) após cada atendimento. */
export function buildBusyRanges(
  s: SettingsRow,
  appts: { startTime: string; endTime: string; status: string }[],
  blocks: { startTime: string; endTime: string }[]
): BusyRange[] {
  const busy: BusyRange[] = appts
    .filter((a) => a.status !== "cancelado")
    .map((a) => {
      const end = Math.min(toMin(a.endTime) + s.bufferMinutes, 23 * 60 + 59);
      return { start: a.startTime, end: toHHMM(end) };
    });
  for (const b of blocks) busy.push({ start: b.startTime, end: b.endTime });
  return busy;
}

export interface SlotAvailability {
  all: string[];
  free: string[];
}

/* Horários livres de um dia para um serviço */
export function computeFreeSlots(
  s: SettingsRow,
  serviceDuration: number,
  dateStr: string,
  busy: BusyRange[]
): SlotAvailability {
  const all = allSlotStarts(s, serviceDuration);
  const isToday = dateStr === todayStr();
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const busyMin = busy.map((b) => [toMin(b.start), toMin(b.end)] as const);

  const free = all.filter((t) => {
    const start = toMin(t);
    const end = start + serviceDuration;
    // hoje: exige antecedência mínima
    if (isToday && start < nowMin + s.minAdvanceMinutes) return false;
    // conflito com agendamento ou bloqueio (com buffer)
    for (const [bs, be] of busyMin) {
      if (overlaps(start, end, bs, be)) return false;
    }
    return true;
  });

  return { all, free };
}

