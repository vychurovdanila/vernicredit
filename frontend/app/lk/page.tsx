"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  LogOut,
  Loader2,
  CheckCircle2,
  Circle,
  Upload,
  Camera,
  FileText,
  AlertTriangle,
  Send,
  Check,
  Home,
  Plus,
  Bell,
  Download,
  Mail,
  MessageSquare,
  FileCheck2,
  Wallet,
  Clock,
} from "lucide-react";
import {
  registerUser,
  loginUser,
  getMe,
  createApplication,
  getMyApplications,
  uploadApplicationDocument,
  submitApplicationForReview,
  clearToken,
  getToken,
  getApiErrorMessage,
  type Application,
  type ApplicationDocument,
  type CreditType,
  type User,
} from "@/src/api/client";

// ---- Shared design tokens (mirror the marketing home page) ----
const CARD =
  "bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-[0_12px_36px_rgba(15,23,42,0.05)]";
const HEADING = "text-[rgb(6,25,69)] font-extrabold";
const PRIMARY_BTN =
  "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold rounded-xl px-6 py-3 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed";
const EMERALD_PANEL = "bg-emerald-50/85 border border-emerald-200 text-emerald-950";

const CREDIT_TYPE_LABELS: Record<CreditType, string> = {
  auto: "Автокредит",
  consumer: "Потребительский кредит",
  card: "Кредитная карта",
};

// Human-readable status labels.
const STATUS_LABELS: Record<string, string> = {
  new: "Ожидает загрузки договора",
  audit: "Договор на проверке у юриста",
  strategy: "Готовим стратегию возврата",
  in_progress: "Работа с банком идёт",
  payout: "Выплата на карту",
  completed: "Дело завершено",
  suspended: "Дело приостановлено",
};

// The four-stage visual case tracker.
const STAGES = [
  { id: 1, title: "Экспресс-расчёт", desc: "Предварительная вилка возврата" },
  { id: 2, title: "Загрузка и аудит договора", desc: "Юрист проверяет условия" },
  { id: 3, title: "Стратегия и документы", desc: "Формируем пакет в банк" },
  { id: 4, title: "Выплата на карту", desc: "Деньги приходят вам" },
];

// Maps an application status to the currently completed stage (1..4).
function stageForStatus(status: string): number {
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

// Safely formats any numeric-like value into the ru-RU locale. Guards against
// null/undefined/NaN coming from the API so formatting never throws during SSR
// hydration or after a partial payload.
function formatRub(value: unknown): string {
  const num = Number(value ?? 0);
  return Number.isFinite(num) ? num.toLocaleString("ru-RU") : "0";
}

// Safely formats a date string. Returns "Сегодня" for empty/invalid values so
// rendering never throws on a missing or malformed timestamp from the API.
function formatDate(value?: string | null): string {
  if (value === null || value === undefined || value === "") return "Сегодня";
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

// Coerces any thrown/error value into a primitive string so React never tries
// to render an object (which triggers "Objects are not valid as a React child").
function asErrorMessage(value: unknown): string {
  if (typeof value === "string") return value;
  if (value instanceof Error) return value.message || "";
  if (value === null || value === undefined) return "";
  return String(value);
}

function docTypeLabel(value: string): string {
  const map: Record<string, string> = {
    contract: "Договор",
    passport: "Паспорт",
    insurance: "Страхование",
    statement: "Заявление",
    other: "Документ",
  };
  return map[value] ?? value;
}

// Never returns undefined: falls back to the raw value, then to a generic label.
function creditTypeLabel(value: unknown): string {
  if (typeof value === "string" && value in CREDIT_TYPE_LABELS) {
    return CREDIT_TYPE_LABELS[value as CreditType];
  }
  if (typeof value === "string" && value) return value;
  return "Кредит";
}

// Never returns undefined for an unknown status key.
function statusLabel(value: unknown): string {
  if (typeof value === "string" && value in STATUS_LABELS) {
    return STATUS_LABELS[value];
  }
  if (typeof value === "string" && value) return value;
  return "В работе";
}

function statusBadgeClass(status: string): string {
  if (status === "completed" || status === "payout") {
    return "bg-emerald-50/85 border border-emerald-200 text-emerald-950";
  }
  if (status === "suspended") {
    return "bg-amber-50 border border-amber-200 text-amber-900";
  }
  return "bg-blue-50 border border-blue-200 text-[rgb(6,25,69)]";
}

// ---- Page shell ----

// Chromium-only install prompt event, typed locally because it is not part of
// the standard TypeScript DOM lib.
interface BeforeInstallPromptEvent extends Event {
  readonly platforms?: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt: () => Promise<void>;
}

export default function PersonalCabinetPage() {
  // Tracks whether a user session is active so the header can gate the
  // logout button. Reported upward by CabinetContent.
  const [authed, setAuthed] = useState<boolean>(false);

  // useSearchParams must live inside a Suspense boundary for a clean build.
  return (
    <div className="bg-[#F4F7FB] min-h-screen flex flex-col">
      <CabinetHeader authenticated={authed} />
      <Suspense
        fallback={
          <div className="flex-1 flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8]" />
          </div>
        }
      >
        <CabinetContent onAuthChange={setAuthed} />
      </Suspense>
      <CabinetFooter />
    </div>
  );
}

function CabinetHeader({ authenticated }: { authenticated: boolean }) {
  const router = useRouter();
  return (
    <header className="bg-white/90 backdrop-blur border-b border-slate-200/80 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo only — no link back to "/", to avoid a redirect loop */}
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-[#1D4ED8]" />
          <span className={`text-lg ${HEADING}`}>Vernicredit</span>
        </div>
        <div className="flex items-center gap-2">
          {authenticated && (
            <button
              type="button"
              onClick={() => {
                clearToken();
                router.replace("/");
              }}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[rgb(6,25,69)] px-3 py-2 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Выйти</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

function CabinetFooter() {
  return (
    <footer className="bg-[rgb(5,20,55)] text-slate-300 mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-center text-sm">
        <p className="flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Данные защищены по 152-ФЗ
        </p>
        <p className="mt-2 text-slate-400 text-xs">
          © {new Date().getFullYear()} Vernicredit. 0 ₽ предоплаты — комиссия только после зачисления средств банком.
        </p>
      </div>
    </footer>
  );
}

// ---- Main content: orchestrates auth gating and the dashboard ----

function CabinetContent({
  onAuthChange,
}: {
  onAuthChange: (authed: boolean) => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Query context handed over from the calculator.
  const queryEmail = searchParams.get("email") ?? "";
  // "register" opens the registration tab first; anything else shows "Вход".
  const queryMode = searchParams.get("mode") ?? "";
  const queryType = (searchParams.get("type") ?? "") as CreditType | "";
  const queryBank = searchParams.get("bank") ?? "";
  const queryAmount = Number(searchParams.get("amount") ?? "");
  const cameFromCalculator = Boolean(queryType && queryBank && queryAmount > 0);
  // Step 3 onboarding: opened right after a brand-new registration.
  const queryWelcome = searchParams.get("welcome") === "1";
  const queryChannel = searchParams.get("channel") ?? "";

  const [user, setUser] = useState<User | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [booting, setBooting] = useState<boolean>(true);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  // Toggles the in-cabinet creation form. Opens automatically when there is no
  // application yet so the client can start right away without leaving /lk.
  const [mode, setMode] = useState<"dashboard" | "create">("dashboard");
  // Guards against creating the application more than once on login.
  const autoCreatedRef = useRef<boolean>(false);
  // Ensures the token/localStorage is only read after hydration, preventing
  // client-side exceptions from server/client markup mismatches.
  const [mounted, setMounted] = useState<boolean>(false);
  // Step 3 onboarding overlay: shown once for a freshly registered user.
  const [showWelcome, setShowWelcome] = useState<boolean>(false);
  // Optional late name entry stored locally until the profile API supports it.
  const [nameDraft, setNameDraft] = useState<string>("");
  const [savedName, setSavedName] = useState<string>("");

  // ---- PWA state ----
  // Deferred "install app" event captured from `beforeinstallprompt`.
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  // Current browser push permission ("default" | "granted" | "denied").
  const [pushPermission, setPushPermission] = useState<NotificationPermission>("default");

  useEffect(() => {
    setMounted(true);
  }, []);

  // Register the service worker and hook the PWA install prompt.
  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Registration failures (e.g. plain HTTP in dev) must stay silent.
      });
    }

    if ("Notification" in window) {
      setPushPermission(Notification.permission);
    }

    const handleBeforeInstall = (event: Event) => {
      // Prevent the default mini-infobar so we can show our own CTA.
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  // Ask the browser for notification permission; also touches the SW so the
  // registration is active before a backend subscription is ever created.
  const requestPushNotifications = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    try {
      const permission = await Notification.requestPermission();
      setPushPermission(permission);
      if (permission === "granted" && "serviceWorker" in navigator) {
        await navigator.serviceWorker.ready;
      }
    } catch {
      // Ignore: the UI simply keeps the previous permission state.
    }
  }, []);

  // Trigger the native install dialog when the browser exposed the event.
  const promptInstallApp = useCallback(async () => {
    if (!installEvent) return;
    try {
      await installEvent.prompt();
      await installEvent.userChoice;
    } catch {
      // Ignore dismissals/unsupported flows.
    } finally {
      setInstallEvent(null);
    }
  }, [installEvent]);

  // True only when the browser actually offers the native install dialog.
  const canInstallApp = installEvent !== null;

  // Load the current user and their applications.
  // Staff accounts (admin/manager) are redirected straight to the CRM.
  const loadProfile = useCallback(async () => {
    const me = await getMe();
    if (!me || typeof me !== "object") {
      throw new Error("Не удалось загрузить профиль.");
    }
    const roles = Array.isArray(me.roles) ? me.roles : [];
    if (roles.includes("admin") || roles.includes("manager")) {
      router.replace("/admin");
      return { me, list: [] as Application[] };
    }
    setUser(me);
    // Guard against a non-array payload so downstream `.map`/`.find` never throws.
    const raw = await getMyApplications();
    const list = Array.isArray(raw) ? raw : [];
    setApplications(list);
    return { me, list };
  }, [router]);

  // On mount: if a token exists, restore the session (only after hydration).
  useEffect(() => {
    if (!mounted) return;
    let active = true;
    const bootstrap = async () => {
      if (!getToken()) {
        setBooting(false);
        return;
      }
      try {
        await loadProfile();
      } catch {
        clearToken();
      } finally {
        if (active) setBooting(false);
      }
    };
    bootstrap();
    return () => {
      active = false;
    };
  }, [loadProfile, mounted]);

  // Notify the header whenever the session state changes.
  useEffect(() => {
    onAuthChange(Boolean(user));
  }, [user, onAuthChange]);

  // Open the Step 3 onboarding overlay once a freshly registered user lands in
  // the cabinet with the ?welcome=1 flag set.
  useEffect(() => {
    if (!mounted) return;
    if (queryWelcome && user) {
      setShowWelcome(true);
    }
  }, [mounted, queryWelcome, user]);

  // Restore a locally saved name so the inline field is pre-filled.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = window.localStorage.getItem("vernicredit_full_name");
    if (stored) {
      setSavedName(stored);
      setNameDraft(stored);
    }
  }, []);

  // Persist the late-entered name locally (the profile API has no name update).
  const saveName = () => {
    const value = nameDraft.trim();
    if (!value || typeof window === "undefined") return;
    window.localStorage.setItem("vernicredit_full_name", value);
    setSavedName(value);
  };

  // Close the onboarding overlay and strip ?welcome from the URL.
  const closeWelcome = () => {
    setShowWelcome(false);
    if (typeof window !== "undefined") {
      window.history.replaceState({}, "", "/lk");
    }
  };

  // After auth: turn calculator context into an application when needed.
  const syncApplicationFromCalculator = useCallback(
    async (list: Application[]) => {
      if (!cameFromCalculator || autoCreatedRef.current) return;
      // Skip if the user already has at least one application.
      if (list.length > 0) {
        autoCreatedRef.current = true;
        return;
      }
      autoCreatedRef.current = true;
      try {
        const created = await createApplication({
          credit_type: queryType as CreditType,
          bank: queryBank,
          loan_amount: queryAmount,
        });
        setApplications([created]);
      } catch (err: unknown) {
        // Auto-creation must never block a successful login/registration.
        // Surface the problem in the dashboard instead of throwing upward.
        setError(asErrorMessage(extractErrorMessage(err)));
      }
      // Drop the query string so a refresh does not re-trigger creation.
      router.replace("/lk");
    },
    [cameFromCalculator, queryType, queryBank, queryAmount, router],
  );

  const handleAuthSuccess = useCallback(async () => {
    // Loading the profile must succeed (it sets `user`). Any downstream failure
    // (e.g. auto-creating an application from the calculator) is swallowed so a
    // successful login is never reported as an error.
    const { list } = await loadProfile();
    try {
      await syncApplicationFromCalculator(list);
    } catch (err: unknown) {
      setError(asErrorMessage(extractErrorMessage(err)));
    }
    // Perform a clean full reload of the cabinet instead of toggling the
    // in-memory AuthPanel -> Dashboard state. A fresh navigation guarantees the
    // freshly stored token is picked up by the bootstrap effect and avoids a
    // client-side render crash right after a new user registration.
    if (typeof window !== "undefined") {
      window.location.assign("/lk");
    }
  }, [loadProfile, syncApplicationFromCalculator]);

  // Upload a contract file for a given application, refresh the list, and
  // return the created document so the UI can append it immediately.
  const handleUpload = useCallback(
    async (applicationId: number, file: File): Promise<ApplicationDocument> => {
      const doc = await uploadApplicationDocument(applicationId, file);
      const list = await getMyApplications();
      setApplications(list);
      return doc;
    },
    [],
  );

  // Submit the document package of an application for legal review, refresh the
  // list, and return the updated application.
  const handleSubmit = useCallback(
    async (applicationId: number): Promise<Application> => {
      const updated = await submitApplicationForReview(applicationId);
      const list = await getMyApplications();
      setApplications(list);
      return updated;
    },
    [],
  );

  // Keep the creation form open whenever the user has no applications yet.
  useEffect(() => {
    if (!booting && user && applications.length === 0) {
      setMode("create");
    }
  }, [booting, user, applications.length]);

  const handleCreated = useCallback((created: Application) => {
    setApplications([created]);
    setMode("dashboard");
  }, []);

  if (booting) {
    return (
      <div className="flex-1 flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8]" />
      </div>
    );
  }

  if (!user) {
    return (
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <AuthPanel
          defaultEmail={queryEmail}
          defaultTab={queryMode === "register" ? "register" : "login"}
          cameFromCalculator={cameFromCalculator}
          onSuccess={handleAuthSuccess}
        />
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl sm:text-3xl ${HEADING}`}>
            Личный кабинет
            {typeof user.full_name === "string" && user.full_name
              ? `, ${user.full_name}`
              : savedName
                ? `, ${savedName}`
                : ""}
          </h1>
          <p className="text-slate-500 mt-1 text-sm">{typeof user.email === "string" ? user.email : ""}</p>

          {/* Inline late name entry: only while the profile has no full name. */}
          {!(typeof user.full_name === "string" && user.full_name) && !savedName && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-sm text-slate-500">Как к вам обращаться?</span>
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Ваше имя"
                className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
              <button
                type="button"
                onClick={saveName}
                disabled={!nameDraft.trim()}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] border border-slate-200 rounded-xl px-3 py-1.5 hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Check className="w-4 h-4" />
                Сохранить
              </button>
            </div>
          )}
        </div>
        {applications.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setError("");
              setMode("create");
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] border border-slate-200 rounded-xl px-4 py-2 hover:bg-blue-50 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Новая заявка
          </button>
        )}
      </div>

      {typeof error === "string" && error && (
        <div className={`${EMERALD_PANEL} mb-5 rounded-xl px-4 py-3 text-sm`}>
          {error}
        </div>
      )}

      {mode === "create" ? (
        <CreateApplicationCard
          onCreated={handleCreated}
          onError={(message) => setError(asErrorMessage(message))}
        />
      ) : (
        <Dashboard
          applications={applications}
          onUpload={handleUpload}
          onSubmit={handleSubmit}
          onError={(message) => setError(asErrorMessage(message))}
          onRequestNotifications={requestPushNotifications}
          onInstallApp={promptInstallApp}
          canInstallApp={canInstallApp}
          pushPermission={pushPermission}
        />
      )}

      {busy && (
        <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Обработка…
        </p>
      )}

      {/* Step 3 onboarding overlay: shown once for a freshly registered user. */}
      {showWelcome && <WelcomeOnboarding channel={queryChannel} onClose={closeWelcome} />}
    </main>
  );
}



// ---- Step 3: welcome onboarding overlay ----

// Compact onboarding shown once to a freshly registered user. Mirrors the
// calculator modal styling (same size, 3rd step indicator bar active).
function WelcomeOnboarding({
  channel,
  onClose,
}: {
  channel: string;
  onClose: () => void;
}) {
  const points: { Icon: typeof FileText; title: string; desc: string }[] = [
    {
      Icon: FileCheck2,
      title: "Загрузка договора",
      desc: "прикрепите фото или PDF страниц кредита для точного расчёта.",
    },
    {
      Icon: Clock,
      title: "Аудит юриста за 15 минут",
      desc: "проверим условия банка и подготовим план возврата.",
    },
    {
      Icon: MessageSquare,
      title: "Чат с менеджером",
      desc: "общайтесь прямо в кабинете, в Telegram или MAX.",
    },
    {
      Icon: Wallet,
      title: "Документы и выплата",
      desc: "скачивайте готовые претензии и следите за статусом до зачисления денег.",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-3">
      <div className="relative max-w-md w-full bg-white rounded-3xl p-5 sm:p-6 shadow-2xl animate-modal-pop">
        {/* Header: "Шаг 3 из 3" + step indicator with the 3rd bar active. */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
            Шаг 3 из 3
          </span>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  n === 3 ? "w-6 bg-primary" : n < 3 ? "w-4 bg-primary/50" : "w-4 bg-slate-200"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="text-center mb-4">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mb-3">
            <CheckCircle2 className="w-6 h-6 text-[#1D4ED8]" />
          </div>
          <h2 className={`text-lg sm:text-xl ${HEADING}`}>
            Добро пожаловать в Личный кабинет!
          </h2>
          <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
            Ваша заявка уже создана. Здесь вы полностью контролируете возврат средств:
          </p>
          {channel && (
            <p className="text-xs text-slate-400 mt-1.5">
              Вы выбрали связь через {channel === "max" ? "MAX" : "Telegram"} — мы продолжим
              общение там же.
            </p>
          )}
        </div>

        <ul className="space-y-2.5 mb-5">
          {points.map(({ Icon, title, desc }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="bg-blue-50 w-8 h-8 rounded-xl flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4 text-[#1D4ED8]" />
              </span>
              <p className="text-sm text-slate-700 leading-snug">
                <span className="font-semibold text-[rgb(6,25,69)]">{title}</span> — {desc}
              </p>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className={`${PRIMARY_BTN} w-full`}
        >
          Понятно
        </button>
      </div>
    </div>
  );
}

// ---- Scenario A: unauthenticated visitor ----

type AuthTab = "register" | "login";

function AuthPanel({
  defaultEmail,
  defaultTab,
  cameFromCalculator,
  onSuccess,
}: {
  defaultEmail: string;
  defaultTab: AuthTab;
  cameFromCalculator: boolean;
  onSuccess: () => Promise<void>;
}) {
  // "Вход" opens first by default; "Регистрация" only if the URL asked for it.
  const [tab, setTab] = useState<AuthTab>(defaultTab);
  const [email, setEmail] = useState<string>(defaultEmail);
  const [password, setPassword] = useState<string>("");
  const [fullName, setFullName] = useState<string>("");
  const [consent, setConsent] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  // Short hint shown after tapping Telegram / MAX (links the messenger after
  // an email sign-in so there is never a dead-end one-click button).
  const [channelHint, setChannelHint] = useState<string>("");

  // Keep the email field in sync if the query parameter arrives later.
  useEffect(() => {
    if (defaultEmail) setEmail(defaultEmail);
  }, [defaultEmail]);

  const passwordValid = password.length >= 8;
  const canSubmit =
    email.trim().length > 0 &&
    passwordValid &&
    (tab === "login" || (fullName.trim().length > 0 && consent));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!canSubmit) return;
    setLoading(true);
    try {
      if (tab === "register") {
        await registerUser({
          email: email.trim(),
          password,
          full_name: fullName.trim(),
          consent_pd: true,
        });
      }
      // Register then login so we always end up with a JWT.
      await loginUser({ email: email.trim(), password });
      await onSuccess();
    } catch (err: unknown) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md w-full mx-auto">
      {/* Compact context banner (only when arriving from the calculator). */}
      {cameFromCalculator && (
        <div className={`${EMERALD_PANEL} ${CARD} p-4 flex items-start gap-3 mb-4`}>
          <span className="bg-emerald-100 w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </span>
          <div>
            <p className="font-semibold text-sm">Ваш предварительный расчёт готов</p>
            <p className="text-xs mt-0.5 text-emerald-900/80 leading-relaxed">
              Откройте кабинет, чтобы загрузить договор и получить план возврата.
            </p>
          </div>
        </div>
      )}

      {/* Auth card: opens at the first screen, no long promo blocks. */}
      <div className={`${CARD} p-5 sm:p-7`}>
        {/* Fast one-click channels: Telegram / MAX. */}
        <div className="grid grid-cols-2 gap-2.5 mb-3">
          <button
            type="button"
            onClick={() =>
              setChannelHint(
                "Войдите по Email ниже, а затем привяжите Telegram в разделе «Связь с менеджером».",
              )
            }
            className="bg-[#229ED9] hover:bg-[#1d8cc2] text-white font-semibold py-2.5 rounded-xl text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Send className="w-4 h-4" />
            Telegram
          </button>
          <button
            type="button"
            onClick={() =>
              setChannelHint(
                "Войдите по Email ниже, а затем привяжите MAX в разделе «Связь с менеджером».",
              )
            }
            className="bg-gradient-to-r from-[#5B5CE6] to-[#3B82F6] hover:opacity-95 text-white font-semibold py-2.5 rounded-xl text-sm transition-opacity"
          >
            MAX
          </button>
        </div>

        {channelHint && (
          <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 mb-3 leading-relaxed">
            {channelHint}
          </p>
        )}

        {/* Tabs: Вход first and active by default, Регистрация second. */}
        <div className="flex rounded-xl bg-slate-100 p-1 mb-4">
          <button
            type="button"
            onClick={() => setTab("login")}
            className={`flex-1 text-sm font-semibold py-2.5 rounded-lg transition-all ${
              tab === "login"
                ? "bg-white text-[rgb(6,25,69)] shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Вход
          </button>
          <button
            type="button"
            onClick={() => setTab("register")}
            className={`flex-1 text-sm font-semibold py-2.5 rounded-lg transition-all ${
              tab === "register"
                ? "bg-white text-[rgb(6,25,69)] shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Регистрация
          </button>
        </div>

        <h2 className={`text-xl mb-5 ${HEADING}`}>
          {tab === "register" ? "Создать личный кабинет" : "Вход в кабинет"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {tab === "register" && (
            <Field label="Имя">
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Иван Иванов"
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </Field>
          )}

          <Field label="Email">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.ru"
              autoComplete="email"
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </Field>

          <Field label="Пароль">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Минимум 8 символов"
              autoComplete={tab === "register" ? "new-password" : "current-password"}
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
            {password.length > 0 && !passwordValid && (
              <p className="text-xs text-rose-600 mt-1.5">
                Пароль должен содержать минимум 8 символов.
              </p>
            )}
          </Field>

          {tab === "register" && (
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <span
                className={`mt-0.5 w-5 h-5 shrink-0 rounded-md border flex items-center justify-center transition-all ${
                  consent
                    ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                    : "bg-white border-slate-300"
                }`}
              >
                {consent && <Check className="w-3.5 h-3.5" />}
              </span>
              <input
                type="checkbox"
                className="sr-only"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span className="text-xs text-slate-600 leading-relaxed">
                Я согласен на обработку персональных данных в соответствии с 152-ФЗ и
                принимаю условия сервиса.
              </span>
            </label>
          )}

          {typeof error === "string" && error && (
            <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={!canSubmit || loading} className={`${PRIMARY_BTN} w-full`}>
            {loading ? (
              <span className="inline-flex items-center gap-2 justify-center">
                <Loader2 className="w-4 h-4 animate-spin" />
                {tab === "register" ? "Создаём кабинет…" : "Входим…"}
              </span>
            ) : tab === "register" ? (
              "Создать кабинет"
            ) : (
              "Войти"
            )}
          </button>

          <p className="flex items-center justify-center gap-2 text-xs text-slate-500 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
            Данные защищены по 152-ФЗ, без передачи третьим лицам
          </p>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-slate-700 mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function extractErrorMessage(err: unknown): string {
  // Surface the API's detail field when present; otherwise a generic hint.
  return getApiErrorMessage(
    err,
    "Не удалось выполнить действие. Проверьте данные и попробуйте снова.",
  );
}


// ---- Scenario B: authenticated dashboard ----

// ---- In-cabinet application creation form (no redirect to the home page) ----

const CREATION_BANKS = [
  "Т-Банк",
  "Сбербанк",
  "ВТБ",
  "Альфа-Банк",
  "Газпромбанк",
  "Другой банк",
];

const CREATION_OPTIONS: {
  value: CreditType;
  label: string;
  minPct: number;
  maxPct: number;
  Icon: typeof Home;
}[] = [
  { value: "auto", label: "Автокредит", minPct: 8, maxPct: 18, Icon: Home },
  { value: "consumer", label: "Потребительский", minPct: 6, maxPct: 16, Icon: FileText },
  { value: "card", label: "Карта", minPct: 6, maxPct: 16, Icon: ShieldCheck },
];

function CreateApplicationCard({
  onCreated,
  onError,
}: {
  onCreated: (application: Application) => void;
  onError: (message: string) => void;
}) {
  const [creditType, setCreditType] = useState<CreditType>("auto");
  const [bank, setBank] = useState<string>(CREATION_BANKS[0]);
  const [amount, setAmount] = useState<number>(1200000);
  const [creating, setCreating] = useState<boolean>(false);

  const option =
    CREATION_OPTIONS.find((o) => o.value === creditType) ?? CREATION_OPTIONS[0];
  const rangeMin = Math.round((amount * option.minPct) / 100);
  const rangeMax = Math.round((amount * option.maxPct) / 100);
  const canSubmit = amount >= 50000 && bank.trim().length > 0;

  const handleCreate = async () => {
    if (!canSubmit || creating) return;
    setCreating(true);
    try {
      const created = await createApplication({
        credit_type: creditType,
        bank,
        loan_amount: amount,
      });
      onCreated(created);
    } catch (err: unknown) {
      onError(extractErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className={`${CARD} p-5 sm:p-7`}>
      <div className="flex items-center gap-3 mb-5">
        <span className="bg-blue-50 w-11 h-11 rounded-xl flex items-center justify-center shrink-0">
          <Plus className="w-5 h-5 text-[#1D4ED8]" />
        </span>
        <div>
          <h2 className={`text-xl ${HEADING}`}>Создать заявку на возврат</h2>
          <p className="text-slate-500 text-sm mt-0.5">
            Выберите кредит, укажите банк и сумму — расчёт появится сразу.
          </p>
        </div>
      </div>

      <p className="text-sm font-medium text-slate-700 mb-2">Тип кредита</p>
      <div className="grid grid-cols-3 gap-2 mb-5">
        {CREATION_OPTIONS.map((o) => {
          const Icon = o.Icon;
          const active = creditType === o.value;
          return (
            <button
              key={o.value}
              type="button"
              onClick={() => setCreditType(o.value)}
              className={`flex flex-col items-center gap-1.5 py-3 px-2 text-xs font-semibold rounded-xl border transition-all ${
                active
                  ? "bg-[#1D4ED8] border-[#1D4ED8] text-white shadow-sm"
                  : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-center leading-tight">{o.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-5">
        <label className="block">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Банк</span>
          <select
            value={bank}
            onChange={(e) => setBank(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
          >
            {CREATION_BANKS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">
            Сумма кредита
          </span>
          <input
            type="number"
            min={50000}
            step={10000}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value) || 0)}
            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
          />
          <span className="block text-xs text-slate-400 mt-1">Минимум 50 000 ₽</span>
        </label>
      </div>

      <div className={`${EMERALD_PANEL} rounded-xl p-4 mb-5`}>
        <p className="text-xs font-medium text-emerald-800/80 mb-1">
          Предварительная вилка возврата ({option.minPct}–{option.maxPct}%)
        </p>
        <p className="text-2xl font-extrabold">
          {formatRub(rangeMin)} – {formatRub(rangeMax)} ₽
        </p>
        <p className="text-xs text-emerald-900/70 mt-1">
          Итоговая сумма зависит от условий банка и результатов аудита договора.
        </p>
      </div>

      <button
        type="button"
        onClick={handleCreate}
        disabled={!canSubmit || creating}
        className={`${PRIMARY_BTN} w-full inline-flex items-center justify-center gap-2`}
      >
        {creating ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Создаём заявку…
          </>
        ) : (
          <>
            <Upload className="w-4 h-4" />
            Создать заявку и перейти к загрузке договора
          </>
        )}
      </button>
    </div>
  );
}

function EmptyState() {
  return (
    <div className={`${CARD} p-8 sm:p-12 text-center`}>
      <div className="mx-auto w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center mb-4">
        <FileText className="w-6 h-6 text-[#1D4ED8]" />
      </div>
      <h2 className={`text-xl ${HEADING} mb-2`}>У вас пока нет заявок</h2>
      <p className="text-slate-500 text-sm max-w-md mx-auto mb-6">
        Начните с экспресс-расчёта на главной странице — мы подготовим вилку возврата и
        проведём вас по всем этапам дела.
      </p>
      <Link href="/" className={`inline-flex ${PRIMARY_BTN}`}>
        Рассчитать возврат
      </Link>
    </div>
  );
}

function Dashboard({
  applications,
  onUpload,
  onSubmit,
  onError,
  onRequestNotifications,
  onInstallApp,
  canInstallApp,
  pushPermission,
}: {
  applications: Application[];
  onUpload: (applicationId: number, file: File) => Promise<ApplicationDocument>;
  onSubmit: (applicationId: number) => Promise<Application>;
  onError: (message: string) => void;
  onRequestNotifications: () => Promise<void>;
  onInstallApp: () => Promise<void>;
  canInstallApp: boolean;
  pushPermission: NotificationPermission;
}) {
  // Defensive: the parent may momentarily pass a non-array during state churn.
  const safeApps = Array.isArray(applications) ? applications : [];
  const [activeId, setActiveId] = useState<number>(safeApps[0]?.id ?? 0);

  // Keep the active application valid when the list changes.
  useEffect(() => {
    if (!safeApps.some((a) => a.id === activeId) && safeApps.length > 0) {
      setActiveId(safeApps[0].id);
    }
  }, [safeApps, activeId]);

  const active = safeApps.find((a) => a.id === activeId) ?? safeApps[0];

  // Nothing to render yet — show the friendly empty state instead of crashing.
  if (!active) {
    return <EmptyState />;
  }

  return (
    <div className="grid lg:grid-cols-3 gap-6 lg:gap-8 items-start">
      {/* Main column */}
      <div className="lg:col-span-2 space-y-6">
        {safeApps.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {safeApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => setActiveId(app.id)}
                className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-all ${
                  app.id === active.id
                    ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                    : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                }`}
              >
                {creditTypeLabel(app.credit_type)} · заявка №{app.id}
              </button>
            ))}
          </div>
        )}

        <ActiveApplicationCard application={active} />
        <StageTracker status={active.status} />
        <UploadBlock
          application={active}
          onUpload={onUpload}
          onSubmit={onSubmit}
          onError={onError}
        />
      </div>

      {/* Side column */}
      <div className="space-y-6">
        <PwaCard
          onRequestNotifications={onRequestNotifications}
          onInstallApp={onInstallApp}
          canInstallApp={canInstallApp}
          pushPermission={pushPermission}
        />
        <ManagerCard />
        <TermsCard />
      </div>
    </div>
  );
}

function ActiveApplicationCard({ application }: { application: Application }) {
  return (
    <div className={`${CARD} p-5 sm:p-7`}>
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h2 className={`text-xl ${HEADING}`}>{application.bank}</h2>
          <p className="text-slate-500 text-sm mt-0.5">
            {creditTypeLabel(application.credit_type)} · заявка №{application.id}
          </p>
        </div>
        <span
          className={`text-xs font-semibold px-3 py-1.5 rounded-full whitespace-nowrap ${statusBadgeClass(
            application.status,
          )}`}
        >
          {statusLabel(application.status)}
        </span>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-5">
        <div className="rounded-xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-500 mb-1">Сумма кредита</p>
          <p className={`text-lg ${HEADING}`}>{formatRub(application.loan_amount)} ₽</p>
        </div>
        <div className="rounded-xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-500 mb-1">Дата заявки</p>
          <p className={`text-lg ${HEADING}`}>{formatDate(application.created_at)}</p>
        </div>
      </div>

      <div className={`${EMERALD_PANEL} rounded-xl p-4`}>
        <p className="text-xs font-medium text-emerald-800/80 mb-1">
          Предварительная вилка возврата
        </p>
        <p className="text-2xl font-extrabold">
          {formatRub(application.pre_return_min)} – {formatRub(application.pre_return_max)} ₽
        </p>
        <p className="text-xs text-emerald-900/70 mt-1">
          Итоговая сумма зависит от условий банка и результатов аудита договора.
        </p>
      </div>
    </div>
  );
}

function StageTracker({ status }: { status: string }) {
  const currentStage = stageForStatus(status);

  return (
    <div className={`${CARD} p-5 sm:p-7`}>
      <h3 className={`text-lg ${HEADING} mb-5`}>Этапы дела</h3>
      <ol className="space-y-4">
        {STAGES.map((stage) => {
          const done = stage.id < currentStage;
          const isCurrent = stage.id === currentStage;
          return (
            <li key={stage.id} className="flex items-start gap-4">
              <span
                className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all ${
                  done
                    ? "bg-emerald-100 border-emerald-300 text-emerald-700"
                    : isCurrent
                      ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                      : "bg-white border-slate-200 text-slate-400"
                }`}
              >
                {done ? (
                  <Check className="w-4 h-4" />
                ) : isCurrent ? (
                  <Circle className="w-3 h-3 fill-current" />
                ) : (
                  `0${stage.id}`
                )}
              </span>
              <div className="pt-1">
                <p
                  className={`font-semibold ${
                    done || isCurrent ? "text-[rgb(6,25,69)]" : "text-slate-400"
                  }`}
                >
                  {stage.title}
                </p>
                <p className="text-sm text-slate-500 mt-0.5">{stage.desc}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function UploadBlock({
  application,
  onUpload,
  onSubmit,
  onError,
}: {
  application: Application;
  onUpload: (applicationId: number, file: File) => Promise<ApplicationDocument>;
  onSubmit: (applicationId: number) => Promise<Application>;
  onError: (message: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState<boolean>(false);
  const [uploading, setUploading] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [uploaded, setUploaded] = useState<ApplicationDocument[]>(
    Array.isArray(application.documents) ? application.documents : [],
  );

  // Re-sync the visible list when the parent application changes.
  useEffect(() => {
    setUploaded(Array.isArray(application.documents) ? application.documents : []);
  }, [application.id, application.documents]);

  // Reset the submission banner when switching to another application.
  useEffect(() => {
    setSubmitted(false);
  }, [application.id]);

  // A new upload invalidates the previous submission so the package can be
  // re-sent to the lawyer with the freshly added pages.
  useEffect(() => {
    setSubmitted(false);
  }, [uploaded.length]);

  const ALLOWED = [".pdf", ".jpg", ".jpeg", ".png"];
  const MAX_BYTES = 15 * 1024 * 1024;

  const handleFiles = async (files: FileList | null) => {
    setLocalError("");
    const file = files?.[0];
    if (!file) return;

    const ext = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
    if (!ALLOWED.includes(ext)) {
      setLocalError("Разрешены только файлы PDF, JPG и PNG.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setLocalError("Файл превышает лимит 15 МБ.");
      return;
    }

    setUploading(true);
    try {
      const doc = await onUpload(application.id, file);
      setUploaded((prev) => [...prev, doc]);
    } catch (err: unknown) {
      const message = extractErrorMessage(err);
      setLocalError(message);
      onError(message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
      if (cameraRef.current) cameraRef.current.value = "";
    }
  };

  const handleSubmit = async () => {
    setLocalError("");
    setSubmitting(true);
    try {
      await onSubmit(application.id);
      setSubmitted(true);
    } catch (err: unknown) {
      const message = extractErrorMessage(err);
      setLocalError(message);
      onError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`${CARD} p-5 sm:p-7`}>
      <h3 className={`text-lg ${HEADING} mb-1`}>Загрузка страниц договора</h3>
      <p className="text-slate-500 text-sm mb-5">
        Прикрепите фотографии или скан договора — юрист проверит условия и подготовит план возврата.
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition-all ${
          dragging
            ? "border-[#1D4ED8] bg-blue-50/60"
            : "border-slate-300 bg-slate-50/60 hover:border-slate-400"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        {uploading ? (
          <div className="flex flex-col items-center text-[#1D4ED8]">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="font-medium text-sm">Загружаем файл…</p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <span className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mb-3">
              <Upload className="w-6 h-6 text-[#1D4ED8]" />
            </span>
            <p className="font-semibold text-[rgb(6,25,69)]">
              Перетащите файл сюда или нажмите для выбора
            </p>
            <p className="text-xs text-slate-500 mt-1.5">PDF, JPG или PNG · до 15 МБ</p>
          </div>
        )}
      </div>

      {/* Mobile camera capture: opens the rear camera and uploads the shot at once. */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <button
        type="button"
        onClick={() => cameraRef.current?.click()}
        disabled={uploading || submitting}
        className="sm:hidden mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#1D4ED8] text-[#1D4ED8] font-semibold py-3.5 hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Camera className="w-5 h-5" />
        Сделать фото страницы
      </button>

      {typeof localError === "string" && localError && (
        <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm mt-4">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{localError}</span>
        </div>
      )}

      {uploaded.length > 0 && (
        <ul className="mt-5 space-y-2">
          {uploaded.map((doc) => (
            <li
              key={doc.id}
              className="flex items-center gap-3 rounded-xl border border-slate-200/80 px-4 py-3"
            >
              <span className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 text-emerald-600" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[rgb(6,25,69)] truncate">
                  {docTypeLabel(doc.doc_type)} · файл №{doc.id}
                </p>
                <p className="text-xs text-slate-500">Загружен {formatDate(doc.created_at)}</p>
              </div>
              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-1 shrink-0">
                {doc.status === "uploaded"
                  ? "Загружен"
                  : typeof doc.status === "string" && doc.status
                    ? doc.status
                    : "Загружен"}
              </span>
            </li>
          ))}
        </ul>
      )}

      {uploaded.length > 0 && (
        <div className="mt-5">
          {submitting ? (
            <div className="w-full flex items-center justify-center gap-2 bg-[#1D4ED8] text-white font-semibold rounded-xl py-3.5">
              <Loader2 className="w-5 h-5 animate-spin" />
              Отправляем пакет документов...
            </div>
          ) : submitted ? (
            <div className="w-full flex items-start gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3.5 text-sm font-medium">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Документы переданы юристу • Заявка взята в аудит (ответ в течение 15 минут)
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={uploading}
              className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white w-full py-3.5 rounded-xl font-semibold inline-flex items-center justify-center gap-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-5 h-5" />
              {application.status === "audit"
                ? "Отправить обновлённый пакет на проверку"
                : "Отправить документы на проверку юристу"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}


function PwaCard({
  onRequestNotifications,
  onInstallApp,
  canInstallApp,
  pushPermission,
}: {
  onRequestNotifications: () => Promise<void>;
  onInstallApp: () => Promise<void>;
  canInstallApp: boolean;
  pushPermission: NotificationPermission;
}) {
  // Tracks the in-flight state of the permission request button.
  const [requesting, setRequesting] = useState<boolean>(false);

  const notificationsEnabled = pushPermission === "granted";
  const notificationsBlocked = pushPermission === "denied";

  const handleEnable = async () => {
    setRequesting(true);
    try {
      await onRequestNotifications();
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className={`${CARD} p-5 sm:p-6`}>
      <div className="flex items-center gap-2 mb-1">
        <Bell className="w-5 h-5 text-[#1D4ED8]" />
        <h3 className={`text-lg ${HEADING}`}>Уведомления и приложение (PWA)</h3>
      </div>
      <p className="text-slate-500 text-sm mb-4">
        Следите за делом как в обычном приложении — прямо с экрана телефона.
      </p>

      <div className="space-y-3">
        {/* Push notifications */}
        {notificationsEnabled ? (
          <div className={`${EMERALD_PANEL} rounded-xl px-4 py-3 text-sm font-medium flex items-start gap-2`}>
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <span>Уведомления включены • Продублируем на Email</span>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={handleEnable}
              disabled={requesting || notificationsBlocked}
              className={`${PRIMARY_BTN} w-full inline-flex items-center justify-center gap-2`}
            >
              {requesting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Bell className="w-5 h-5" />
              )}
              Включить Push-уведомления
            </button>
            {notificationsBlocked && (
              <p className="text-xs text-slate-500 leading-relaxed">
                Уведомления заблокированы в настройках браузера. Разрешите их для
                Vernicredit — и мы продублируем каждое обновление на Email.
              </p>
            )}
          </>
        )}

        {/* PWA install */}
        {canInstallApp ? (
          <button
            type="button"
            onClick={onInstallApp}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#1D4ED8] text-[#1D4ED8] font-semibold px-6 py-3 hover:bg-blue-50 transition-colors"
          >
            <Download className="w-5 h-5" />
            Установить как приложение
          </button>
        ) : (
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
            <p className="text-xs text-slate-600 leading-relaxed flex items-start gap-2">
              <Download className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
              <span>
                Нажмите «Поделиться» → «На экран Домой» в Safari/Chrome, чтобы
                следить за делом как в приложении.
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function ManagerCard() {
  return (
    <div className={`${CARD} p-5 sm:p-6`}>
      <div className={`${EMERALD_PANEL} rounded-xl p-4 mb-5`}>
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-sm leading-relaxed">
            Ваш персональный менеджер на связи и ведёт дело от аудита до выплаты.
          </p>
        </div>
      </div>

      <h3 className={`text-lg ${HEADING} mb-1`}>Связь с менеджером</h3>
      <p className="text-slate-500 text-sm mb-4">
        Все документы, расчёты и вопросы доступны прямо здесь и дублируются на вашу почту.
      </p>

      {/* Primary channels: in-cabinet messages and email */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2.5 rounded-xl border border-[#1D4ED8]/25 bg-blue-50/70 px-4 py-3">
          <MessageSquare className="w-5 h-5 text-[#1D4ED8] shrink-0" />
          <span className="text-sm font-semibold text-[rgb(6,25,69)]">
            Переписка в кабинете и по Email
          </span>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed pl-1">
          Все документы, расчёты и вопросы доступны прямо здесь и дублируются на вашу
          почту.
        </p>
      </div>

      {/* Telegram stays as an optional extra channel */}
      <p className="text-xs text-slate-500 mb-2">Или написать в Telegram, если удобнее</p>
      <a
        href="https://t.me/vernicredit_support"
        target="_blank"
        rel="noopener noreferrer"
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 text-[rgb(6,25,69)] font-semibold px-6 py-3 mb-5 hover:bg-slate-50 transition-colors"
      >
        <Send className="w-4 h-4" />
        Написать менеджеру в Telegram
      </a>

      <p className="text-sm font-medium text-[rgb(6,25,69)] mb-2">
        Какие страницы договора лучше сфотографировать:
      </p>
      <ul className="space-y-2 text-sm text-slate-600">
        <li className="flex items-start gap-2">
          <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          Титульный лист договора
        </li>
        <li className="flex items-start gap-2">
          <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          Индивидуальные условия
        </li>
        <li className="flex items-start gap-2">
          <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          Заявление и полис страхования
        </li>
      </ul>
    </div>
  );
}

function TermsCard() {
  return (
    <div className={`${CARD} p-5 sm:p-6`}>
      <h3 className={`text-lg ${HEADING} mb-3`}>Условия работы</h3>
      <div className={`${EMERALD_PANEL} rounded-xl p-4 mb-4`}>
        <p className="text-2xl font-extrabold">0 ₽</p>
        <p className="text-sm mt-0.5">предоплаты за работу по вашему делу</p>
      </div>
      <p className="text-sm text-slate-600 leading-relaxed">
        Комиссию вы оплачиваете только после того, как банк зачислит средства на вашу
        карту. Никаких платежей вперёд.
      </p>
    </div>
  );
}

