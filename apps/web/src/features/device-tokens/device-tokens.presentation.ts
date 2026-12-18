import { deviceTokenActivityWindowDays } from "@conti/domain/device-tokens";
import { formatDateInBrazil } from "@conti/shared/date-time";

export function formatDeviceTokenDate(value: string) {
  return formatDateInBrazil(new Date(value), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).replace(" de ", " ");
}

export function formatDeviceTokenLastUsed(value: string | null) {
  if (!value) return "Ainda não usado";
  return `Usado em ${formatDeviceTokenDate(value)}`;
}

export function formatDeviceTokenQrCodeValue(token: string) {
  return `conti://companion/token?v=1&token=${encodeURIComponent(token)}`;
}

export function formatDeviceTokenRecentCaptures(count: number) {
  const period = `nos últimos ${deviceTokenActivityWindowDays} dias`;
  if (count === 0) return `Nenhuma captura ${period}`;
  return `${count} ${count === 1 ? "captura" : "capturas"} ${period}`;
}
