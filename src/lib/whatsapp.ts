/* Geração de links wa.me com mensagens prontas */

export function waLink(number: string, message: string): string {
  const n = (number || "").replace(/\D/g, "");
  return `https://wa.me/${n}?text=${encodeURIComponent(message)}`;
}

export const genericBookingMessage = () =>
  "Olá! Gostaria de agendar um horário.";

export function bookingMessage(
  name: string,
  service: string,
  dateLabel: string,
  time: string
): string {
  return [
    "Olá! Acabei de fazer um agendamento pelo site.",
    "",
    `Nome: ${name}`,
    `Serviço: ${service}`,
    `Data: ${dateLabel}`,
    `Horário: ${time}`,
    "",
    "Aguardo a confirmação. Obrigada!",
  ].join("\n");
}

export function cancelMessage(
  name: string,
  service: string,
  dateLabel: string,
  time: string
): string {
  return [
    "Olá! Gostaria de cancelar ou reagendar meu horário.",
    "",
    `Nome: ${name}`,
    `Serviço: ${service}`,
    `Data: ${dateLabel}`,
    `Horário: ${time}`,
  ].join("\n");
}

