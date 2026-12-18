import {
  formatMobilePairingQrPayload,
  mobilePairingCodeLifetimeMinutes,
} from "@conti/domain/mobile-pairing";
import { formatDateInBrazil } from "@conti/shared/date-time";

export function formatMobileSessionDate(value: string) {
  return formatDateInBrazil(new Date(value), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).replace(" de ", " ");
}

export function formatMobilePairingQrCodeValue(serverOrigin: string, code: string) {
  return formatMobilePairingQrPayload({ serverOrigin, code });
}

export function formatMobilePairingLifetimeLabel() {
  return `Válido por ${mobilePairingCodeLifetimeMinutes} minutos para um único uso.`;
}
