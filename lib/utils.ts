export interface WorkHoursStatus {
  isOpen: boolean;
  openStr: string;
  closeStr: string;
}

/**
 * Safely applies alpha transparency to a hex or CSS color string.
 */
export function withAlpha(color: string, hexAlpha: string, pct: number): string {
  if (/^#[0-9a-fA-F]{6}$/.test(color)) {
    return `${color}${hexAlpha}`;
  }
  return `color-mix(in srgb, ${color} ${pct}%, transparent)`;
}

/**
 * Deterministic price formatter with space as thousands separator (e.g., 1460 -> "1 460").
 * Identical on SSR and client to prevent hydration mismatches.
 */
export function formatPrice(price: number): string {
  return Math.round(price)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/**
 * Returns current time in Asia/Bishkek (UTC+6) as minutes since midnight.
 * Must only be called on the client (e.g., inside useEffect) to avoid hydration mismatches.
 */
export function getBishkekMinutesNow(): number {
  try {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Bishkek",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = formatter.formatToParts(new Date());
    const hourPart = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
    const minutePart = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    return (hourPart % 24) * 60 + minutePart;
  } catch {
    const now = new Date();
    const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
    return (utcMinutes + 6 * 60) % (24 * 60);
  }
}

/**
 * Parses work hours strings like "10:00 - 23:00" or "10:00-02:00" (handles midnight crossover).
 * Returns null if the format is non-standard.
 */
export function parseWorkHoursStatus(
  workHours: string | null | undefined,
  nowMinutes: number
): WorkHoursStatus | null {
  if (!workHours) return null;

  const match = workHours
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const openH = Number(match[1]);
  const openM = Number(match[2]);
  const closeH = Number(match[3]);
  const closeM = Number(match[4]);

  if (
    openH < 0 ||
    openH > 23 ||
    openM < 0 ||
    openM > 59 ||
    closeH < 0 ||
    closeH > 24 ||
    closeM < 0 ||
    closeM > 59 ||
    (closeH === 24 && closeM !== 0)
  ) {
    return null;
  }

  const openTotal = openH * 60 + openM;
  const closeTotal = closeH === 24 ? 24 * 60 : closeH * 60 + closeM;

  if (openTotal === closeTotal) return null;

  const openStr = `${String(openH).padStart(2, "0")}:${String(openM).padStart(2, "0")}`;
  const closeStr = `${String(closeH).padStart(2, "0")}:${String(closeM).padStart(2, "0")}`;

  const isOpen =
    closeTotal > openTotal
      ? nowMinutes >= openTotal && nowMinutes < closeTotal
      : nowMinutes >= openTotal || nowMinutes < closeTotal;

  return { isOpen, openStr, closeStr };
}

/**
 * Sanitizes a WhatsApp phone number, converting 10-digit leading-0 local KG numbers to 996XXXXXXXXX.
 */
export function normalizeWhatsAppPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    digits = `996${digits.slice(1)}`;
  }
  return digits;
}

/**
 * Formats a normalized phone number for display (e.g., "+996 555 123 456").
 */
export function formatPhonePretty(phone: string | null | undefined): string {
  const digits = normalizeWhatsAppPhone(phone);
  if (digits.length === 12 && digits.startsWith("996")) {
    return `+996 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9, 12)}`;
  }
  if (digits.length > 0) {
    return `+${digits}`;
  }
  return "";
}
