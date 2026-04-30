import { format } from "date-fns";
import { pt } from "date-fns/locale";

export function formatMt(value: number | undefined | null): string {
  if (value === undefined || value === null) return "0,00 MT";
  const num = new Intl.NumberFormat("pt-PT", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  return `${num} MT`;
}

export function formatPhone(phone: string | undefined | null): string {
  if (!phone) return "";
  // Strip non-digits
  const digits = phone.replace(/\D/g, "");
  // If it starts with 258, format it
  if (digits.length >= 12 && digits.startsWith("258")) {
    const country = digits.slice(0, 3);
    const prefix = digits.slice(3, 5);
    const mid = digits.slice(5, 8);
    const end = digits.slice(8, 12);
    return `+${country} ${prefix} ${mid} ${end}`;
  }
  return phone;
}

export function formatDate(dateStr: string | undefined | null, formatStr: string = "dd MMM yyyy, HH:mm"): string {
  if (!dateStr) return "";
  try {
    const date = new Date(dateStr);
    return format(date, formatStr, { locale: pt });
  } catch (e) {
    return dateStr;
  }
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
