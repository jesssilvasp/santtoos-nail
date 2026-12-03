/* Utilitários de formatação pt-BR */

export const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export const durationLabel = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h${m}`;
};

export const WEEKDAYS_FULL = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
];

export const WEEKDAYS_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

const pad = (n: number) => String(n).padStart(2, "0");

export const localDateStr = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayStr = () => localDateStr(new Date());

export const addDaysStr = (base: Date, days: number) => {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return localDateStr(d);
};

export const parseDateStr = (s: string) => new Date(`${s}T12:00:00`);

export const formatDateBR = (dateStr: string) => {
  const d = parseDateStr(dateStr);
  const weekday = d.toLocaleDateString("pt-BR", { weekday: "long" });
  const day = d.getDate();
  const month = d.toLocaleDateString("pt-BR", { month: "long" });
  const year = d.getFullYear();
  return {
    weekday,
    day,
    month,
    year,
    iso: `${pad(day)}/${pad(d.getMonth() + 1)}/${year}`,
    short: `${WEEKDAYS_SHORT[d.getDay()]} ${pad(day)}/${pad(d.getMonth() + 1)}`,
    long: `${weekday}, ${day} de ${month} de ${year}`,
  };
};

export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

