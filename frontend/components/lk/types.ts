import { getApiErrorMessage, type CreditType } from "@/src/api/client";

export const CARD =
  "bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-[0_12px_36px_rgba(15,23,42,0.05)]";
export const HEADING = "text-[rgb(6,25,69)] font-extrabold";
export const PRIMARY_BTN =
  "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold rounded-xl px-6 py-3 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed";
export const EMERALD_PANEL = "bg-emerald-50/85 border border-emerald-200 text-emerald-950";

export type CabinetTab = "chat" | "case" | "profile";
export type AuthTab = "register" | "login";
export type NotifyChannel = "email" | "telegram" | "max";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms?: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt: () => Promise<void>;
}

export type WizardHandoff = {
  preReturnMin: number;
  preReturnMax: number;
  creditType: string;
  amount: number;
  bank: string;
  cardWidth?: number;
  cardHeight?: number;
};

export const CREDIT_TYPE_LABELS: Record<CreditType, string> = {
  auto: "Автокредит",
  consumer: "Потребительский кредит",
  card: "Кредитная карта",
};

export const STATUS_LABELS: Record<string, string> = {
  new: "Ожидает загрузки договора",
  audit: "Договор на проверке у юриста",
  strategy: "Готовим стратегию возврата",
  in_progress: "Работа с банком идёт",
  payout: "Выплата на карту",
  completed: "Дело завершено",
  suspended: "Дело приостановлено",
};

export const STAGES = [
  { id: 1, title: "Экспресс-расчёт", desc: "Предварительная вилка возврата" },
  { id: 2, title: "Загрузка и аудит договора", desc: "Юрист проверяет условия" },
  { id: 3, title: "Стратегия и документы", desc: "Формируем пакет в банк" },
  { id: 4, title: "Выплата на карту", desc: "Деньги приходят вам" },
];

export function stageForStatus(status: string): number {
  switch (status) {
    case "new":
      return 1;
    case "audit":
      return 2;
    case "strategy":
    case "in_progress":
      return 3;
    case "payout":
    case "completed":
      return 4;
    default:
      return 1;
  }
}

export function formatRub(value: unknown): string {
  const num = Number(value ?? 0);
  return Number.isFinite(num) ? num.toLocaleString("ru-RU") : "0";
}

export function formatDate(value?: string | null): string {
  if (!value) return "Сегодня";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Сегодня";
  try {
    return date.toLocaleDateString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return "Сегодня";
  }
}

export function asErrorMessage(value: unknown): string {
  if (typeof value === "string") return value;
  if (value instanceof Error) return value.message || "";
  if (value === null || value === undefined) return "";
  return String(value);
}

export function extractErrorMessage(err: unknown): string {
  return getApiErrorMessage(
    err,
    "Не удалось выполнить действие. Проверьте данные и попробуйте снова.",
  );
}

export function formatRuPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  let normalized = digits;
  if (normalized.startsWith("8")) {
    normalized = "7" + normalized.slice(1);
  } else if (!normalized.startsWith("7")) {
    normalized = "7" + normalized;
  }
  const rest = normalized.slice(1, 11);
  if (rest.length === 0) return "+7 ";
  const area = rest.slice(0, 3);
  const mid = rest.slice(3, 6);
  const tail = rest.slice(6, 8);
  const last = rest.slice(8, 10);
  let out = "+7";
  if (area) out += ` (${area}`;
  if (area.length === 3) out += ")";
  if (mid) out += ` ${mid}`;
  if (tail) out += `-${tail}`;
  if (last) out += `-${last}`;
  return out;
}

export function docTypeLabel(value: string): string {
  const map: Record<string, string> = {
    contract: "Договор",
    passport: "Паспорт",
    insurance: "Страхование",
    statement: "Заявление",
    other: "Документ",
  };
  return map[value] ?? value;
}

export function creditTypeLabel(value: unknown): string {
  if (typeof value === "string" && value in CREDIT_TYPE_LABELS) {
    return CREDIT_TYPE_LABELS[value as CreditType];
  }
  if (typeof value === "string" && value) return value;
  return "Кредит";
}

export function statusLabel(value: unknown): string {
  if (typeof value === "string" && value in STATUS_LABELS) {
    return STATUS_LABELS[value];
  }
  if (typeof value === "string" && value) return value;
  return "В работе";
}

export function statusBadgeClass(status: string): string {
  if (status === "completed" || status === "payout") {
    return "bg-emerald-50/85 border border-emerald-200 text-emerald-950";
  }
  if (status === "suspended") {
    return "bg-amber-50 border border-amber-200 text-amber-900";
  }
  return "bg-blue-50 border border-blue-200 text-[rgb(6,25,69)]";
}

export function isStandalonePwa(): boolean {
  if (typeof window === "undefined") return false;
  const displayMode = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone = (window.navigator as { standalone?: boolean }).standalone === true;
  return displayMode || iosStandalone;
}

export function isIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  return /iPad|iPhone|iPod/.test(window.navigator.userAgent || "");
}
