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
  MessageCircle,
  Briefcase,
  User as UserIcon,
  Lock,
  Copy,
  Video,
  Gift,
  Phone,
  Mic,
  Paperclip,
  Smartphone,
  Calculator,
  BadgeCheck,
  X,
  ChevronRight,
} from "lucide-react";
import {
  registerUser,
  loginUser,
  getMe,
  createApplication,
  getMyApplications,
  uploadApplicationDocument,
  submitApplicationForReview,
  updateMyProfile,
  getApplicationMessages,
  sendApplicationMessage,
  requestCallback,
  clearToken,
  getToken,
  getApiErrorMessage,
  type Application,
  type ApplicationDocument,
  type ApplicationMessage,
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

// Formats a Russian phone number into "+7 (900) 626-22-33" as the user types.
// Strips everything but digits, normalizes the leading 8/7 country code, and
// progressively inserts the standard grouping so the field always stays tidy.
function formatRuPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  // Normalize a leading 7/8 country code to a single leading 7.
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
          // While useSearchParams() is dehydrating, keep the welcome overlay
          // visible on the very first frame if the URL carries ?welcome=1 so
          // the modal never disappears for a single frame during hydration.
          typeof window !== "undefined" &&
          window.location.search.includes("welcome=1") ? (
            <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
              <WelcomeOnboarding onClose={() => {}} />
            </main>
          ) : (
            <div className="flex-1 flex items-center justify-center py-24">
              <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8]" />
            </div>
          )
        }
      >
        <CabinetContent onAuthChange={setAuthed} />
      </Suspense>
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
  // Tracks whether the user has closed the welcome overlay. Kept separate from
  // showWelcome so the overlay can also be dismissed while the cabinet is still
  // booting (before the profile / applications have loaded).
  const [welcomeDismissed, setWelcomeDismissed] = useState<boolean>(false);
  // Optional late name entry stored locally until the profile API supports it.
  const [savedName, setSavedName] = useState<string>("");

  // ---- PWA state ----
  // Deferred "install app" event captured from `beforeinstallprompt`.
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  // Current browser push permission ("default" | "granted" | "denied").
  const [pushPermission, setPushPermission] = useState<NotificationPermission>("default");
  // Becomes true once the user performs any target action in the cabinet
  // (uploads a contract, sends a chat message, requests a callback, or saves
  // their name/phone). The PWA install popup only appears after this flips true.
  const [hasCompletedAction, setHasCompletedAction] = useState<boolean>(false);

  // Idempotent marker invoked by every target action in the cabinet.
  const markActionComplete = useCallback(() => {
    setHasCompletedAction(true);
  }, []);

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

  // Restore a locally saved name so the greeting title stays in sync.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = window.localStorage.getItem("vernicredit_full_name");
    if (stored) {
      setSavedName(stored);
    }
  }, []);

  // Close the onboarding overlay and strip ?welcome from the URL.
  const closeWelcome = () => {
    setShowWelcome(false);
    setWelcomeDismissed(true);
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

  // Reflect a profile update (name/phone) in the local user state so the
  // greeting, chat inline card and profile tab stay in sync without reload.
  const handleProfileUpdate = useCallback((updated: User) => {
    setUser(updated);
  }, []);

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
    // When the user arrives from the calculator with ?welcome=1, render the
    // welcome overlay on the very first frame (even while the profile and
    // applications are still loading in the background) so the master card never
    // flickers or disappears during the handoff from the calculator page.
    if (queryWelcome && !welcomeDismissed) {
      return (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <WelcomeOnboarding onClose={closeWelcome} />
        </main>
      );
    }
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
      <div className="mb-6">
        <h1 className={`text-2xl sm:text-3xl ${HEADING}`}>
          Личный кабинет
          {typeof user.full_name === "string" && user.full_name
            ? `, ${user.full_name}`
            : savedName
              ? `, ${savedName}`
              : ""}
        </h1>
        <p className="text-slate-500 mt-1 text-sm">{typeof user.email === "string" ? user.email : ""}</p>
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
          user={user}
          applications={applications}
          onUpload={handleUpload}
          onSubmit={handleSubmit}
          onProfileUpdate={handleProfileUpdate}
          onError={(message) => setError(asErrorMessage(message))}
          onRequestNotifications={requestPushNotifications}
          onInstallApp={promptInstallApp}
          canInstallApp={canInstallApp}
          pushPermission={pushPermission}
          onActionComplete={markActionComplete}
          onNewApplication={() => {
            setError("");
            setMode("create");
          }}
        />
      )}

      {busy && (
        <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Обработка…
        </p>
      )}

      {/* Step 3 onboarding overlay: shown once for a freshly registered user. */}
      {showWelcome && <WelcomeOnboarding onClose={closeWelcome} />}

      {/* Deferred PWA install popup: browser only, fires 2 min after the user
          completes a target action in the cabinet, once per user. */}
      <InstallPopup
        canInstallApp={canInstallApp}
        onInstallApp={promptInstallApp}
        hasCompletedAction={hasCompletedAction}
      />
    </main>
  );
}



// ---- Step 2 -> Step 3: seamless welcome handoff overlay ----

// Shape of the snapshot saved by the calculator right before the redirect.
type WizardHandoff = {
  preReturnMin: number;
  preReturnMax: number;
  creditType: string;
  amount: number;
  bank: string;
  cardWidth?: number;
  cardHeight?: number;
};

const CREDIT_TYPE_TEXT: Record<string, string> = {
  auto: "Автокредит",
  consumer: "Потребкредит",
  card: "Кредитная карта",
};

// Compact onboarding overlay. Opens on /lk?welcome=1 and replays the last step
// of the calculator flow without changing the card dimensions:
//  - for the first 500ms it shows Step 2 (data restored from sessionStorage),
//  - then it morphs to Step 3 with the 3rd indicator bar active.
function WelcomeOnboarding({ onClose }: { onClose: () => void }) {
  // Step 3 content — vertical feature cards styled like the calculator chips.
  const points: {
    title: string;
    desc: string;
    icon: typeof Upload;
    badge: string;
    panel: string;
  }[] = [
    {
      title: "Загрузка договора",
      desc: "Прикрепите фото или PDF страниц кредита для точного аудита.",
      icon: Upload,
      badge: "bg-blue-100 text-[#1D4ED8]",
      panel: "bg-slate-50 border border-slate-200/80",
    },
    {
      title: "Расчёт юриста за 15 минут",
      desc: "Эксперт проверит условия банка и рассчитает точную сумму возврата.",
      icon: Calculator,
      badge: "bg-blue-100 text-[#1D4ED8]",
      panel: "bg-slate-50 border border-slate-200/80",
    },
    {
      title: "Чат с персональным менеджером",
      desc: "Задавайте вопросы прямо в кабинете, в Telegram или MAX.",
      icon: MessageCircle,
      badge: "bg-blue-100 text-[#1D4ED8]",
      panel: "bg-slate-50 border border-slate-200/80",
    },
    {
      title: "Готовые документы и выплата",
      desc: "Получите выверенные заявления в банк и зачисление денег на карту.",
      icon: BadgeCheck,
      badge: "bg-emerald-100 text-emerald-700",
      panel: "bg-emerald-50/85 border border-emerald-200",
    },
  ];

  // Handoff snapshot taken from the calculator. It is read synchronously in a
  // lazy initializer so the very first painted frame already has the exact
  // cardWidth/cardHeight and amounts (no 0 -> amount jump and no flicker).
  // Returns null during SSR and falls back to safe defaults when absent.
  const [handoff] = useState<WizardHandoff | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.sessionStorage.getItem("vernicredit_wizard_handoff");
      return raw ? (JSON.parse(raw) as WizardHandoff) : null;
    } catch {
      // A malformed snapshot must never break the overlay.
      return null;
    }
  });
  // 2 = showing Step 2 for 500ms, 3 = final welcome Step 3.
  const [wizardPhase, setWizardPhase] = useState<2 | 3>(2);

  // After 500ms morph Step 2 -> Step 3 (the indicator bar moves to slot 3).
  useEffect(() => {
    const timer = window.setTimeout(() => setWizardPhase(3), 500);
    return () => window.clearTimeout(timer);
  }, []);

  const formatRub = (value: number) =>
    Number.isFinite(value) ? value.toLocaleString("ru-RU") : "0";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-3">
      {/* Dimensions mirror the natural calculator card captured in the handoff. */}
      <div
        style={{
          width: "100%",
          maxWidth: `${handoff?.cardWidth || 440}px`,
          height: `${handoff?.cardHeight || 640}px`,
          maxHeight: "92dvh",
        }}
        className="relative bg-white rounded-3xl p-5 sm:p-7 flex flex-col justify-between overflow-hidden shadow-2xl"
      >
        {wizardPhase === 2 ? (
          /* ---- Phase 2: replay the Step 2 result card ---- */
          <div className="flex-1 flex flex-col animate-content-fade">
            <div className="flex items-center justify-between gap-3 mb-3 shrink-0">
              <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
                Шаг 2 из 3
              </span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((n) => (
                  <span
                    key={n}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      n === 2 ? "w-6 bg-primary" : n < 2 ? "w-4 bg-primary/50" : "w-4 bg-slate-200"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Compact restored parameter summary. */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 mb-3">
              <div className="flex items-center gap-2 text-xs text-slate-700 flex-wrap">
                <span className="inline-flex items-center gap-1 font-semibold text-[rgb(6,25,69)]">
                  {CREDIT_TYPE_TEXT[handoff?.creditType ?? "auto"] ?? "Автокредит"}
                </span>
                <span className="text-slate-300">•</span>
                <span>{formatRub(handoff?.amount ?? 0)} ₽</span>
                <span className="text-slate-300">•</span>
                <span>{handoff?.bank ?? "Банк"}</span>
              </div>
            </div>

            {/* Restored refund range. */}
            <div className="bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-100 rounded-2xl px-4 py-3">
              <div className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider mb-0.5">
                Возможный возврат по 353-ФЗ
              </div>
              <div className="text-primary font-extrabold text-2xl sm:text-3xl tracking-tight">
                до {formatRub(handoff?.preReturnMax ?? 0)} ₽
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                Предварительный диапазон: от {formatRub(handoff?.preReturnMin ?? 0)} до{" "}
                {formatRub(handoff?.preReturnMax ?? 0)} ₽
              </div>
            </div>

            {/* Status line: the cabinet is being finalized. */}
            <div className="mt-auto flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3 text-sm">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
              Кабинет создан, завершаем настройку...
            </div>
          </div>
        ) : (
          /* ---- Phase 3: final welcome card ---- */
          <div className="flex-1 flex flex-col animate-content-fade">
            <div className="flex items-center justify-between gap-3 mb-4 shrink-0">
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

            <div className="mb-4">
              <h2 className="text-xl font-extrabold text-[rgb(6,25,69)]">
                Добро пожаловать в кабинет!
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Заявка создана. Здесь вы управляете возвратом:
              </p>
            </div>

            <ul className="space-y-3 my-auto">
              {points.map(({ title, desc, icon: Icon, badge, panel }) => (
                <li key={title} className={`flex items-start gap-3 rounded-2xl px-3.5 py-3 ${panel}`}>
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${badge}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[rgb(6,25,69)]">{title}</p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{desc}</p>
                  </div>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={onClose}
              className="mt-auto w-full py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold transition-colors"
            >
              Понятно
            </button>
          </div>
        )}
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

// ---- Tab navigation model ----

type CabinetTab = "chat" | "case" | "profile";

// Persisted key for the "install app popup dismissed" flag.
const PWA_POPUP_KEY = "vernicredit_pwa_popup_dismissed";

// Detects whether the page is running as an installed PWA (standalone) rather
// than in a regular browser tab. Guards against SSR by checking window first.
function isStandalonePwa(): boolean {
  if (typeof window === "undefined") return false;
  const displayMode = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone = (window.navigator as { standalone?: boolean }).standalone === true;
  return displayMode || iosStandalone;
}

// Heuristic iOS Safari detection used to show the manual "Share -> Home Screen"
// instruction instead of the native install button.
function isIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent || "";
  const isIos = /iPad|iPhone|iPod/.test(ua);
  return isIos;
}

// Full dashboard: 3 tabs (manager chat, case & documents, profile settings).
// On mobile it renders a fixed bottom navigation bar with icons.
function Dashboard({
  user,
  applications,
  onUpload,
  onSubmit,
  onProfileUpdate,
  onError,
  onRequestNotifications,
  onInstallApp,
  canInstallApp,
  pushPermission,
  onActionComplete,
  onNewApplication,
}: {
  user: User;
  applications: Application[];
  onUpload: (applicationId: number, file: File) => Promise<ApplicationDocument>;
  onSubmit: (applicationId: number) => Promise<Application>;
  onProfileUpdate: (updated: User) => void;
  onError: (message: string) => void;
  onRequestNotifications: () => Promise<void>;
  onInstallApp: () => Promise<void>;
  canInstallApp: boolean;
  pushPermission: NotificationPermission;
  onActionComplete: () => void;
  onNewApplication: () => void;
}) {
  // Defensive: the parent may momentarily pass a non-array during state churn.
  const safeApps = Array.isArray(applications) ? applications : [];

  const [tab, setTab] = useState<CabinetTab>("chat");

  // Default tab is the chat; other tabs are reachable without applications.
  // `strokeWidth={1.75}` keeps the tab icons minimalist and consistent.
  const tabs: { id: CabinetTab; label: string; short: string; Icon: typeof MessageCircle }[] = [
    { id: "chat", label: "Чат", short: "Чат", Icon: MessageCircle },
    { id: "case", label: "Дела", short: "Дела", Icon: Briefcase },
    { id: "profile", label: "Профиль", short: "Профиль", Icon: UserIcon },
  ];

  return (
    <div className="pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
      {/* Desktop tab bar */}
      <div className="hidden lg:flex items-center gap-1.5 mb-6 bg-white rounded-2xl border border-slate-200/80 p-1.5 shadow-[0_12px_36px_rgba(15,23,42,0.05)]">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
              tab === id
                ? "bg-[#1D4ED8] text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Icon className="w-4 h-4" strokeWidth={1.75} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "chat" && (
        <ManagerChatTab
          user={user}
          applications={safeApps}
          onProfileUpdate={onProfileUpdate}
          onUpload={onUpload}
          onError={onError}
          onActionComplete={onActionComplete}
        />
      )}

      {tab === "case" && (
        <CaseDocumentsTab
          applications={safeApps}
          onUpload={onUpload}
          onSubmit={onSubmit}
          onError={onError}
          onActionComplete={onActionComplete}
          onNewApplication={onNewApplication}
        />
      )}

      {tab === "profile" && (
        <ProfileSettingsTab
          user={user}
          applications={safeApps}
          onProfileUpdate={onProfileUpdate}
          onError={onError}
          onRequestNotifications={onRequestNotifications}
          onInstallApp={onInstallApp}
          canInstallApp={canInstallApp}
          pushPermission={pushPermission}
          onActionComplete={onActionComplete}
        />
      )}

      {/* Mobile bottom tab bar (respects the iOS home-indicator safe area). */}
      <nav
        className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 grid grid-cols-3 lg:hidden pb-[env(safe-area-inset-bottom)]"
      >
        {tabs.map(({ id, short, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
              tab === id ? "text-[#1D4ED8]" : "text-slate-500"
            }`}
          >
            <Icon className="w-5 h-5" strokeWidth={1.75} />
            {short}
          </button>
        ))}
      </nav>
    </div>
  );
}

// ---- Tab 1: manager chat ----

function ManagerChatTab({
  user,
  applications,
  onProfileUpdate,
  onUpload,
  onError,
  onActionComplete,
}: {
  user: User;
  applications: Application[];
  onProfileUpdate: (updated: User) => void;
  onUpload: (applicationId: number, file: File) => Promise<ApplicationDocument>;
  onError: (message: string) => void;
  onActionComplete: () => void;
}) {
  // The chat is bound to the first (active) application when it exists.
  const activeApp = applications[0];

  const [messages, setMessages] = useState<ApplicationMessage[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [text, setText] = useState<string>("");
  const [sending, setSending] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string>("");

  // Inline name entry (shown under the greeting when the profile has no name).
  const displayName = typeof user.full_name === "string" ? user.full_name.trim() : "";
  const [nameDraft, setNameDraft] = useState<string>("");
  const [savingName, setSavingName] = useState<boolean>(false);
  const [nameCardDismissed, setNameCardDismissed] = useState<boolean>(false);

  // Attach / voice / callback UI state.
  const docInputRef = useRef<HTMLInputElement>(null);
  const voiceInputRef = useRef<HTMLInputElement>(null);
  const [attaching, setAttaching] = useState<boolean>(false);
  const [showCallback, setShowCallback] = useState<boolean>(false);
  const [phoneDraft, setPhoneDraft] = useState<string>(
    typeof user.phone === "string" ? user.phone : "",
  );
  const [callbackSending, setCallbackSending] = useState<boolean>(false);
  const [callbackDone, setCallbackDone] = useState<boolean>(false);

  const scrollRef = useRef<HTMLDivElement>(null);


  // Load the thread whenever the active application changes.
  useEffect(() => {
    if (!activeApp) {
      setMessages([]);
      return;
    }
    let alive = true;
    setLoading(true);
    getApplicationMessages(activeApp.id)
      .then((list) => {
        if (alive) setMessages(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        // A missing/failed thread must not break the chat UI.
        if (alive) setMessages([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activeApp]);

  // Keep the message list scrolled to the newest entry.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, loading]);

  // Save the name entered in the greeting card through the profile API.
  const saveName = async () => {
    const value = nameDraft.trim();
    if (!value) return;
    setSavingName(true);
    setLocalError("");
    try {
      const updated = await updateMyProfile({ full_name: value });
      onProfileUpdate(updated);
      setNameCardDismissed(true);
      onActionComplete();
    } catch (err: unknown) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setSavingName(false);
    }
  };

  const handleSend = async () => {
    const value = text.trim();
    if (!value || sending) return;
    if (!activeApp) {
      setLocalError("Сначала создайте заявку — тогда менеджер подключится к чату.");
      return;
    }
    setSending(true);
    setLocalError("");
    try {
      const created = await sendApplicationMessage(activeApp.id, value);
      setText("");
      if (created && typeof created === "object") {
        setMessages((prev) => [...prev, created]);
      } else {
        const list = await getApplicationMessages(activeApp.id);
        setMessages(Array.isArray(list) ? list : []);
      }
      onActionComplete();
    } catch (err: unknown) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setSending(false);
    }
  };


  // Upload a contract page (photo / PDF) straight from the chat input.
  const handleAttach = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!activeApp) {
      setLocalError("Сначала создайте заявку, чтобы прикрепить страницы договора.");
      return;
    }
    setAttaching(true);
    setLocalError("");
    try {
      await onUpload(activeApp.id, file);
      const systemMessage = await sendApplicationMessage(
        activeApp.id,
        `Прикрепил файл: ${file.name}`,
      );
      if (systemMessage && typeof systemMessage === "object") {
        setMessages((prev) => [...prev, systemMessage]);
      }
      onActionComplete();
    } catch (err: unknown) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setAttaching(false);
      if (docInputRef.current) docInputRef.current.value = "";
    }
  };

  // A voice recording is treated like any other attachment (the browser records
  // an audio file which is uploaded through the same endpoint).
  const handleVoice = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!activeApp) {
      setLocalError("Сначала создайте заявку, чтобы записать голосовое.");
      return;
    }
    setAttaching(true);
    setLocalError("");
    try {
      await onUpload(activeApp.id, file);
      const systemMessage = await sendApplicationMessage(
        activeApp.id,
        "Отправил голосовое сообщение",
      );
      if (systemMessage && typeof systemMessage === "object") {
        setMessages((prev) => [...prev, systemMessage]);
      }
      onActionComplete();
    } catch (err: unknown) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setAttaching(false);
      if (voiceInputRef.current) voiceInputRef.current.value = "";
    }
  };

  const submitCallback = async () => {
    const value = phoneDraft.trim();
    if (!value || !activeApp) return;
    setCallbackSending(true);
    setLocalError("");
    try {
      const created = await requestCallback(activeApp.id, value);
      if (created && typeof created === "object") {
        setMessages((prev) => [...prev, created]);
      }
      setCallbackDone(true);
      setShowCallback(false);
      // Reflect the now-saved phone on the local user object.
      onProfileUpdate({ ...user, phone: value });
      onActionComplete();
    } catch (err: unknown) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setCallbackSending(false);
    }
  };


  return (
    <div className="max-w-3xl mx-auto">
      {/* Chat column: clean dialogue only, no extra side cards. */}
      <div>
        <div className={`${CARD} flex flex-col h-[70vh] lg:h-[76vh] overflow-hidden`}>
          {/* Chat header */}
          <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-200/80">
            <span className="relative shrink-0">
              <span className="w-11 h-11 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center font-bold">
                А
              </span>
              <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
            </span>
            <div className="min-w-0">
              <p className={`text-base ${HEADING}`}>Алина</p>
              <p className="text-xs text-slate-500 truncate">
                юрист-координатор Vernicredit · на связи
              </p>
            </div>
          </div>

          {/* Message feed */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 sm:px-5 py-5 space-y-4 bg-[#F4F7FB]"
          >
            {/* Greeting from the manager */}
            <ChatBubble side="manager">
              Здравствуйте! Меня зовут Алина, я ваш юрист-координатор Vernicredit.
              Чтобы точно рассчитать возврат, прикрепите, пожалуйста, страницы договора,
              напишите детали вашей ситуации словами или запишите голосовое сообщение —
              разберёмся вместе.
            </ChatBubble>

            {/* Inline name card: only while the profile has no full_name */}
            {!displayName && !nameCardDismissed && (
              <div className="rounded-2xl border border-[#1D4ED8]/25 bg-white p-4 shadow-sm">
                <p className="font-semibold text-[rgb(6,25,69)] mb-1">
                  Как к вам обращаться?
                </p>
                <p className="text-xs text-slate-500 mb-3">
                  Укажите имя — так к вам будет обращаться менеджер, и оно появится в
                  разделе «Личные настройки».
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder="Например, Иван"
                    className="flex-1 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={saveName}
                      disabled={!nameDraft.trim() || savingName}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold px-4 py-2.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {savingName ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                      Сохранить
                    </button>
                    <button
                      type="button"
                      onClick={() => setNameCardDismissed(true)}
                      className="rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold px-4 py-2.5 hover:bg-slate-50 transition-colors"
                    >
                      Позже
                    </button>
                  </div>
                </div>
              </div>
            )}

            {loading && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" /> Загружаем историю…
              </div>
            )}

            {messages.map((m) => (
              <ChatBubble key={m.id} side={m.sender_id === user.id ? "user" : "manager"}>
                {m.text}
              </ChatBubble>
            ))}

            {callbackDone && (
              <ChatBubble side="manager">
                Отлично! Записал номер — перезвоним в ближайшее время.
              </ChatBubble>
            )}
          </div>


          {/* Callback inline form */}
          {showCallback && (
            <div className="px-4 sm:px-5 py-3 border-t border-slate-200/80 bg-white">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="tel"
                  value={phoneDraft}
                  onChange={(e) => setPhoneDraft(e.target.value)}
                  placeholder="+7 (___) ___-__-__"
                  className="flex-1 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={submitCallback}
                    disabled={phoneDraft.trim().length < 3 || callbackSending}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold px-4 py-2.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {callbackSending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Phone className="w-4 h-4" />
                    )}
                    Жду звонка
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCallback(false)}
                    className="rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold px-3 py-2.5 hover:bg-slate-50 transition-colors"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            </div>
          )}

          {localError && (
            <div className="mx-4 sm:mx-5 mt-3 flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-2.5 text-sm">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{localError}</span>
            </div>
          )}


          {/* Composer */}
          <div className="px-3 sm:px-4 py-3 border-t border-slate-200/80 bg-white">
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() => setShowCallback((v) => !v)}
                title="Заказать звонок"
                className={`shrink-0 w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                  showCallback
                    ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Phone className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => docInputRef.current?.click()}
                disabled={attaching}
                title="Прикрепить фото/PDF договора"
                className="shrink-0 w-10 h-10 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center transition-colors disabled:opacity-50"
              >
                {attaching ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Paperclip className="w-5 h-5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => voiceInputRef.current?.click()}
                disabled={attaching}
                title="Записать голосовое"
                className="shrink-0 w-10 h-10 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center transition-colors disabled:opacity-50"
              >
                <Mic className="w-5 h-5" />
              </button>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                rows={1}
                placeholder="Напишите сообщение…"
                className="flex-1 resize-none bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 max-h-32"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={!text.trim() || sending}
                className="shrink-0 w-10 h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </button>
            </div>
            {/* Hidden file inputs for attachment + voice capture */}
            <input
              ref={docInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => handleAttach(e.target.files)}
            />
            <input
              ref={voiceInputRef}
              type="file"
              accept="audio/*"
              capture
              className="hidden"
              onChange={(e) => handleVoice(e.target.files)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}


// ---- Chat bubble primitive ----

function ChatBubble({
  side,
  children,
}: {
  side: "manager" | "user";
  children: React.ReactNode;
}) {
  const isUser = side === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
            ? "bg-[#1D4ED8] text-white rounded-br-md"
            : "bg-white text-slate-700 border border-slate-200/80 rounded-bl-md"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

// ---- Compact side card: about the personal manager ----

function ManagerAboutCard() {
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

      <h3 className={`text-lg ${HEADING} mb-1`}>Ваш юрист-координатор</h3>
      <p className="text-slate-500 text-sm mb-4">
        Все документы, расчёты и вопросы доступны прямо здесь и дублируются на вашу почту.
      </p>

      <ul className="space-y-2 text-sm text-slate-600">
        <li className="flex items-start gap-2">
          <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          Ответ на сообщение в течение 15 минут в рабочее время
        </li>
        <li className="flex items-start gap-2">
          <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          Аудит договора и стратегия возврата — бесплатно
        </li>
        <li className="flex items-start gap-2">
          <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          Связь в кабинете, по Email, в Telegram и MAX
        </li>
      </ul>
    </div>
  );
}


// ---- Tab 2: case & documents ----

// Items a full legal audit expects the client to provide.
const AUDIT_CHECKLIST = [
  { key: "title", label: "Титульный лист договора" },
  { key: "terms", label: "Индивидуальные условия" },
  { key: "insurance", label: "Заявление / полис страхования" },
];

function CaseDocumentsTab({
  applications,
  onUpload,
  onSubmit,
  onError,
  onActionComplete,
  onNewApplication,
}: {
  applications: Application[];
  onUpload: (applicationId: number, file: File) => Promise<ApplicationDocument>;
  onSubmit: (applicationId: number) => Promise<Application>;
  onError: (message: string) => void;
  onActionComplete: () => void;
  onNewApplication: () => void;
}) {
  const safeApps = Array.isArray(applications) ? applications : [];
  const [activeId, setActiveId] = useState<number>(safeApps[0]?.id ?? 0);

  // Anchor used to scroll from the status badge straight to the upload block.
  const uploadAnchorRef = useRef<HTMLDivElement>(null);

  // Keep the active application valid when the list changes.
  useEffect(() => {
    if (!safeApps.some((a) => a.id === activeId) && safeApps.length > 0) {
      setActiveId(safeApps[0].id);
    }
  }, [safeApps, activeId]);

  const active = safeApps.find((a) => a.id === activeId) ?? safeApps[0];

  // Smoothly scroll to the document upload zone.
  const scrollToUpload = () => {
    uploadAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // The "+ Новая заявка" action lives inside the "Дела" tab header.
  const newApplicationButton = (
    <button
      type="button"
      onClick={onNewApplication}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] border border-slate-200 rounded-xl px-4 py-2 hover:bg-blue-50 transition-colors"
    >
      <Plus className="w-4 h-4" />
      Новая заявка
    </button>
  );

  if (!active) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className={`text-xl ${HEADING}`}>Ваши дела</h2>
          {newApplicationButton}
        </div>
        <EmptyState />
      </div>
    );
  }

  // A checklist item is "done" when at least one matching document exists.
  const hasDocMatching = (needle: string) =>
    (active.documents ?? []).some((d) =>
      `${d.doc_type}`.toLowerCase().includes(needle),
    );

  return (
    <div className="grid lg:grid-cols-3 gap-6 lg:gap-8 items-start">
      {/* Main column */}
      <div className="lg:col-span-2 space-y-6">
        {/* Tab header: title + the "+ Новая заявка" action moved here. */}
        <div className="flex items-center justify-between gap-3">
          <h2 className={`text-xl ${HEADING}`}>Ваши дела</h2>
          {newApplicationButton}
        </div>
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

        <ActiveApplicationCard application={active} onStatusClick={scrollToUpload} />
        <StageTracker status={active.status} />

        {/* Audit checklist */}
        <div className={`${CARD} p-5 sm:p-6`}>
          <h3 className={`text-lg ${HEADING} mb-1`}>Чего не хватает для полного аудита</h3>
          <p className="text-slate-500 text-sm mb-4">
            Прикрепите эти страницы, чтобы юрист подготовил точный план возврата.
          </p>
          <ul className="space-y-2.5">
            {AUDIT_CHECKLIST.map((item) => {
              const done = hasDocMatching(item.key);
              return (
                <li key={item.key} className="flex items-center gap-3">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center border-2 shrink-0 ${
                      done
                        ? "bg-emerald-100 border-emerald-300 text-emerald-700"
                        : "bg-white border-slate-200 text-slate-400"
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : <Circle className="w-2.5 h-2.5 fill-current" />}
                  </span>
                  <span
                    className={`text-sm ${done ? "text-slate-400 line-through" : "text-slate-700"}`}
                  >
                    {item.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Upload + download block (scroll anchor) */}
        <div ref={uploadAnchorRef} className="scroll-mt-24">
          <UploadBlock
            application={active}
            onUpload={onUpload}
            onSubmit={onSubmit}
            onError={onError}
            onActionComplete={onActionComplete}
          />
        </div>
      </div>

      {/* Side column */}
      <div className="space-y-6">
        <CaseStrategyCard status={active.status} />
        <TermsCard onUploadClick={scrollToUpload} />
      </div>
    </div>
  );
}

// Side card explaining the return strategy for the current status.
function CaseStrategyCard({ status }: { status: string }) {
  return (
    <div className={`${CARD} p-5 sm:p-6`}>
      <div className="flex items-center gap-2 mb-1">
        <ShieldCheck className="w-5 h-5 text-[#1D4ED8]" />
        <h3 className={`text-lg ${HEADING}`}>Стратегия возврата</h3>
      </div>
      <p className="text-slate-500 text-sm mb-4">
        Юрист подберёт основания для возврата и согласует шаги с банком.
      </p>
      <ul className="mt-4 space-y-2 text-sm text-slate-600">
        <li className="flex items-start gap-2">
          <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          Комиссию вы платите только после зачисления средств банком
        </li>
        <li className="flex items-start gap-2">
          <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          Никаких предоплат за работу по вашему делу
        </li>
      </ul>
    </div>
  );
}


// ---- Reusable: active application summary card ----

function ActiveApplicationCard({
  application,
  onStatusClick,
}: {
  application: Application;
  onStatusClick?: () => void;
}) {
  return (
    <div className={`${CARD} p-5 sm:p-7`}>
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h2 className={`text-xl ${HEADING}`}>{application.bank}</h2>
          <p className="text-slate-500 text-sm mt-0.5">
            {creditTypeLabel(application.credit_type)} · заявка №{application.id}
          </p>
        </div>
        {/* Clickable status badge: scrolls to the document upload zone. */}
        <button
          type="button"
          onClick={onStatusClick}
          title="Перейти к загрузке документов"
          className={`inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full whitespace-nowrap transition-transform hover:scale-[1.03] ${statusBadgeClass(
            application.status,
          )}`}
        >
          {statusLabel(application.status)}
          {onStatusClick && <ChevronRight className="w-3.5 h-3.5" />}
        </button>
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
                  className={
                    isCurrent
                      ? "text-[#1D4ED8] font-bold animate-soft-pulse"
                      : `font-semibold ${done ? "text-[rgb(6,25,69)]" : "text-slate-400"}`
                  }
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


// ---- Document upload / download block ----

function UploadBlock({
  application,
  onUpload,
  onSubmit,
  onError,
  onActionComplete,
}: {
  application: Application;
  onUpload: (applicationId: number, file: File) => Promise<ApplicationDocument>;
  onSubmit: (applicationId: number) => Promise<Application>;
  onError: (message: string) => void;
  onActionComplete: () => void;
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
      onActionComplete();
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
        Прикрепите фотографии или скан договора — юрист проверит условия и подготовит план
        возврата.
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

      {/* Mobile camera capture: opens the camera and uploads the shot at once. */}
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
              Отправляем пакет документов…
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


// ---- Tab 3: profile settings ----

// Preferred notification channel persisted locally (until a backend field
// exists). Kept as a small enum so the select stays strictly typed.
type NotifyChannel = "email" | "telegram" | "max";

const NOTIFY_CHANNEL_KEY = "vernicredit_notify_channel";

function ProfileSettingsTab({
  user,
  applications,
  onProfileUpdate,
  onError,
  onRequestNotifications,
  onInstallApp,
  canInstallApp,
  pushPermission,
  onActionComplete,
}: {
  user: User;
  applications: Application[];
  onProfileUpdate: (updated: User) => void;
  onError: (message: string) => void;
  onRequestNotifications: () => Promise<void>;
  onInstallApp: () => Promise<void>;
  canInstallApp: boolean;
  pushPermission: NotificationPermission;
  onActionComplete: () => void;
}) {
  const [fullName, setFullName] = useState<string>(
    typeof user.full_name === "string" ? user.full_name : "",
  );
  const [phone, setPhone] = useState<string>(
    typeof user.phone === "string" ? user.phone : "",
  );
  const email = typeof user.email === "string" ? user.email : "";
  const [saving, setSaving] = useState<boolean>(false);
  const [saved, setSaved] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string>("");

  const [channel, setChannel] = useState<NotifyChannel>("email");

  // Only render the "install app" card when the page is NOT already a PWA.
  const [standalone, setStandalone] = useState<boolean>(false);

  useEffect(() => {
    setFullName(typeof user.full_name === "string" ? user.full_name : "");
    setPhone(typeof user.phone === "string" ? user.phone : "");
  }, [user.full_name, user.phone]);

  // Detect standalone mode after hydration and restore the saved channel.
  useEffect(() => {
    setStandalone(isStandalonePwa());
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem(NOTIFY_CHANNEL_KEY);
      if (stored === "email" || stored === "telegram" || stored === "max") {
        setChannel(stored);
      }
    }
  }, []);

  // Persist the selected notification channel locally.
  const changeChannel = (value: NotifyChannel) => {
    setChannel(value);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(NOTIFY_CHANNEL_KEY, value);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setLocalError("");
    try {
      const updated = await updateMyProfile({
        full_name: fullName.trim() || null,
        phone: phone.trim() || null,
      });
      onProfileUpdate(updated);
      setSaved(true);
      onActionComplete();
    } catch (err: unknown) {
      const message = extractErrorMessage(err);
      setLocalError(message);
      onError(message);
    } finally {
      setSaving(false);
    }
  };

  // Referral program unlocks once any application reached a fully paid state.
  const hasPaid = (Array.isArray(applications) ? applications : []).some(
    (a) => a.status === "paid",
  );


  return (
    <div className="grid lg:grid-cols-3 gap-6 lg:gap-8 items-start">
      <div className="lg:col-span-2 space-y-6">
        {/* Editable profile card */}
        <div className={`${CARD} p-5 sm:p-7`}>
          <h3 className={`text-lg ${HEADING} mb-1`}>Личные данные</h3>
          <p className="text-slate-500 text-sm mb-5">
            Так к вам обращается менеджер, и на эти контакты приходят статусы по делу.
          </p>

          <div className="space-y-4">
            <label className="block">
              <span className="block text-sm font-medium text-slate-700 mb-1.5">ФИО</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Иванов Иван Иванович"
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </label>

            <label className="block">
              <span className="block text-sm font-medium text-slate-700 mb-1.5">Email</span>
              <input
                type="email"
                value={email}
                readOnly
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-500 text-sm cursor-not-allowed"
              />
            </label>

            <label className="block">
              <span className="block text-sm font-medium text-slate-700 mb-1.5">Телефон</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(formatRuPhone(e.target.value))}
                onFocus={() => {
                  // Auto-prefill "+7 " the first time the empty field is focused.
                  if (!phone.trim()) setPhone("+7 ");
                }}
                placeholder="+7 (___) ___-__-__"
                inputMode="tel"
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </label>

            <label className="block">
              <span className="block text-sm font-medium text-slate-700 mb-1.5">
                Предпочтительный канал уведомлений
              </span>
              <select
                value={channel}
                onChange={(e) => changeChannel(e.target.value as NotifyChannel)}
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              >
                <option value="email">Email</option>
                <option value="telegram">Telegram</option>
                <option value="max">MAX</option>
              </select>
            </label>
          </div>

          {localError && (
            <div className="mt-4 flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{localError}</span>
            </div>
          )}

          {saved && (
            <div className="mt-4 flex items-start gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3 text-sm font-medium">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <span>Профиль сохранён</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || (!fullName.trim() && !phone.trim())}
            className={`${PRIMARY_BTN} w-full mt-5 inline-flex items-center justify-center gap-2`}
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Сохранить настройки
          </button>
        </div>


        {/* Install-to-homescreen card: hidden entirely inside a standalone PWA. */}
        {!standalone && (
          <div className={`${CARD} p-5 sm:p-7`}>
            <div className="flex items-center gap-2 mb-1">
              <Smartphone className="w-5 h-5 text-[#1D4ED8]" />
              <h3 className={`text-lg ${HEADING}`}>Установить приложение и создать ярлык</h3>
            </div>
            <p className="text-slate-500 text-sm mb-4">
              Добавьте кабинет на главный экран — как обычное приложение.
            </p>

            <ul className="space-y-2.5 mb-5">
              <li className="flex items-start gap-2 text-sm text-slate-700">
                <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                Мгновенные статусы по делу
              </li>
              <li className="flex items-start gap-2 text-sm text-slate-700">
                <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                Быстрый чат с юристом
              </li>
              <li className="flex items-start gap-2 text-sm text-slate-700">
                <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                Доступ к документам в 1 касание
              </li>
            </ul>

            {canInstallApp ? (
              <button
                type="button"
                onClick={onInstallApp}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold px-6 py-3 transition-colors"
              >
                <Download className="w-5 h-5" />
                Установить приложение
              </button>
            ) : (
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                <p className="text-xs text-slate-600 leading-relaxed flex items-start gap-2">
                  <Download className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>
                    На iPhone в Safari нажмите «Поделиться» → «На экран Домой». В Chrome на
                    Android — меню «⋮» → «Установить приложение».
                  </span>
                </p>
              </div>
            )}
          </div>
        )}

        {/* Referral program & video review */}
        {hasPaid ? (
          <ReferralUnlockedCard />
        ) : (
          <div className={`${CARD} p-5 sm:p-7`}>
            <div className="flex items-center gap-2 mb-1">
              <Lock className="w-5 h-5 text-slate-400" />
              <h3 className={`text-lg ${HEADING}`}>Реферальная программа и видеоотзыв</h3>
            </div>
            <p className="text-slate-500 text-sm leading-relaxed">
              Откроется после успешного возврата средств по вашему кредиту: делитесь
              реферальной ссылкой с друзьями и получайте бонус за видеоотзыв.
            </p>
          </div>
        )}
      </div>

      {/* Side column */}
      <div className="space-y-6">
        <PwaCard
          onRequestNotifications={onRequestNotifications}
          pushPermission={pushPermission}
        />
        <ManagerAboutCard />
      </div>
    </div>
  );
}

// Unlocked referral card: shown once an application reached the paid status.
function ReferralUnlockedCard() {
  const [copied, setCopied] = useState<boolean>(false);
  const referralLink = "https://vernicredit.ru/?ref=friend";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access may be blocked; the link stays visible for manual copy.
    }
  };

  return (
    <div className={`${CARD} p-5 sm:p-7`}>
      <div className="flex items-center gap-2 mb-1">
        <Gift className="w-5 h-5 text-[#1D4ED8]" />
        <h3 className={`text-lg ${HEADING}`}>Реферальная программа и видеоотзыв</h3>
      </div>
      <p className="text-slate-500 text-sm mb-4">
        Спасибо, что были с нами! Делитесь ссылкой и получайте бонусы.
      </p>

      <div className={`${EMERALD_PANEL} rounded-xl p-4 mb-4`}>
        <p className="text-xs font-medium text-emerald-800/80 mb-1">
          Приглашено друзей
        </p>
        <p className="text-2xl font-extrabold">0 друзей · 0 ₽ начислено</p>
      </div>

      <label className="block mb-4">
        <span className="block text-sm font-medium text-slate-700 mb-1.5">
          Ваша персональная ссылка
        </span>
        <div className="flex gap-2">
          <input
            type="text"
            value={referralLink}
            readOnly
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-600 text-sm"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 text-[rgb(6,25,69)] font-semibold px-4 py-3 hover:bg-slate-50 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copied ? "Скопировано" : "Копировать"}
          </button>
        </div>
      </label>

      <button type="button" className={`${PRIMARY_BTN} w-full inline-flex items-center justify-center gap-2`}>
        <Video className="w-5 h-5" />
        Записать видеоотзыв по шаблону (ответы на 3 вопроса) и получить бонус
      </button>
    </div>
  );
}


// ---- Notifications side card ----

function PwaCard({
  onRequestNotifications,
  pushPermission,
}: {
  onRequestNotifications: () => Promise<void>;
  pushPermission: NotificationPermission;
}) {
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
        <h3 className={`text-lg ${HEADING}`}>Уведомления</h3>
      </div>
      <p className="text-slate-500 text-sm mb-4">
        Следите за делом прямо с экрана телефона.
      </p>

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
            {requesting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Bell className="w-5 h-5" />}
            Включить Push-уведомления
          </button>
          {notificationsBlocked && (
            <p className="text-xs text-slate-500 leading-relaxed mt-3">
              Уведомления заблокированы в настройках браузера. Разрешите их для Vernicredit —
              и мы продублируем каждое обновление на Email.
            </p>
          )}
        </>
      )}
    </div>
  );
}

// Terms / zero-prepayment card reused across tabs.
function TermsCard({ onUploadClick }: { onUploadClick?: () => void }) {
  return (
    <div className={`${CARD} p-5 sm:p-6`}>
      <h3 className={`text-lg ${HEADING} mb-3`}>Условия работы</h3>
      <div className={`${EMERALD_PANEL} rounded-xl p-4 mb-4`}>
        <p className="text-2xl font-extrabold">0 ₽</p>
        <p className="text-sm mt-0.5">предоплаты за работу по вашему делу</p>
      </div>
      <p className="text-sm text-slate-600 leading-relaxed">
        Комиссию вы оплачиваете только после того, как банк зачислит средства на вашу карту.
        Никаких платежей вперёд.
      </p>
      <p className="text-sm text-slate-600 leading-relaxed mt-3">
        Договор на сопровождение будет сформирован после бесплатного аудита документов.
      </p>
      {onUploadClick && (
        <button
          type="button"
          onClick={onUploadClick}
          className={`${PRIMARY_BTN} w-full mt-4 inline-flex items-center justify-center gap-2`}
        >
          <Upload className="w-5 h-5" />
          Загрузить документы
        </button>
      )}
    </div>
  );
}

// ---- Deferred PWA install popup (2 min after a target action, once per user) ----

// Delay before the install popup appears, counted from the moment the user
// completes their first target action in the cabinet (not from page load).
const PWA_POPUP_DELAY_MS = 120000;

function InstallPopup({
  canInstallApp,
  onInstallApp,
  hasCompletedAction,
}: {
  canInstallApp: boolean;
  onInstallApp: () => Promise<void>;
  hasCompletedAction: boolean;
}) {
  const [visible, setVisible] = useState<boolean>(false);
  const [ios, setIos] = useState<boolean>(false);
  // For iOS (no beforeinstallprompt) the "Установить" button reveals a compact
  // two-step "Поделиться → На экран Домой" hint instead of a native dialog.
  const [showIosHint, setShowIosHint] = useState<boolean>(false);

  // The popup only arms itself AFTER the user has done something meaningful in
  // the cabinet, and only in a browser tab (never inside an installed PWA) and
  // only if the user has not dismissed it before.
  useEffect(() => {
    if (!hasCompletedAction) return;
    if (isStandalonePwa()) return; // Never nag inside an installed PWA.
    if (typeof window === "undefined") return;
    if (window.localStorage.getItem(PWA_POPUP_KEY) === "1") return;

    setIos(isIosSafari());
    const timer = window.setTimeout(() => setVisible(true), PWA_POPUP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [hasCompletedAction]);

  const dismiss = () => {
    setVisible(false);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(PWA_POPUP_KEY, "1");
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm">
      <div className="relative bg-white rounded-2xl border border-slate-200 shadow-2xl p-5">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Закрыть"
          className="absolute top-3 right-3 text-slate-400 hover:text-slate-600"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 mb-2">
          <Smartphone className="w-5 h-5 text-[#1D4ED8]" />
          <p className={`text-base ${HEADING}`}>Установите Vernicredit на телефон</p>
        </div>
        <p className="text-sm text-slate-500 leading-relaxed mb-4">
          Мгновенные статусы по делу, быстрый чат с юристом и документы в 1 касание.
        </p>

        {/* Bright blue primary CTA: triggers the native prompt, or reveals the
            compact iOS 2-step hint when no install event is available. */}
        <button
          type="button"
          onClick={() => {
            if (canInstallApp) {
              onInstallApp();
              dismiss();
            } else {
              setShowIosHint(true);
            }
          }}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold px-6 py-3 shadow-lg shadow-blue-600/25 transition-colors"
        >
          <Download className="w-5 h-5" />
          Установить
        </button>

        {!canInstallApp && showIosHint && (
          <div className="mt-3 rounded-xl bg-blue-50 border border-blue-100 px-3.5 py-3">
            <p className="text-xs text-slate-700 leading-relaxed">
              {ios ? (
                <>
                  <span className="font-semibold text-[rgb(6,25,69)]">Шаг 1.</span> Нажмите
                  «Поделиться» в Safari.
                  <br />
                  <span className="font-semibold text-[rgb(6,25,69)]">Шаг 2.</span> Выберите
                  «На экран Домой».
                </>
              ) : (
                <>Откройте меню браузера и выберите «Установить приложение».</>
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

