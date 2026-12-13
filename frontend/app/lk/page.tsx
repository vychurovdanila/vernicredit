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
  MessageSquare,
  FileCheck2,
  Wallet,
  Clock,
  Lock,
  Copy,
  Video,
  Gift,
  Phone,
  Mic,
  Paperclip,
  Smartphone,
  X,
  ChevronRight,
  UserCog,
  FolderOpen,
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
  auto: "РђРІС‚РѕРєСЂРµРґРёС‚",
  consumer: "РџРѕС‚СЂРµР±РёС‚РµР»СЊСЃРєРёР№ РєСЂРµРґРёС‚",
  card: "РљСЂРµРґРёС‚РЅР°СЏ РєР°СЂС‚Р°",
};

// Human-readable status labels.
const STATUS_LABELS: Record<string, string> = {
  new: "РћР¶РёРґР°РµС‚ Р·Р°РіСЂСѓР·РєРё РґРѕРіРѕРІРѕСЂР°",
  audit: "Р”РѕРіРѕРІРѕСЂ РЅР° РїСЂРѕРІРµСЂРєРµ Сѓ СЋСЂРёСЃС‚Р°",
  strategy: "Р“РѕС‚РѕРІРёРј СЃС‚СЂР°С‚РµРіРёСЋ РІРѕР·РІСЂР°С‚Р°",
  in_progress: "Р Р°Р±РѕС‚Р° СЃ Р±Р°РЅРєРѕРј РёРґС‘С‚",
  payout: "Р’С‹РїР»Р°С‚Р° РЅР° РєР°СЂС‚Сѓ",
  completed: "Р”РµР»Рѕ Р·Р°РІРµСЂС€РµРЅРѕ",
  suspended: "Р”РµР»Рѕ РїСЂРёРѕСЃС‚Р°РЅРѕРІР»РµРЅРѕ",
};

// The four-stage visual case tracker.
const STAGES = [
  { id: 1, title: "Р­РєСЃРїСЂРµСЃСЃ-СЂР°СЃС‡С‘С‚", desc: "РџСЂРµРґРІР°СЂРёС‚РµР»СЊРЅР°СЏ РІРёР»РєР° РІРѕР·РІСЂР°С‚Р°" },
  { id: 2, title: "Р—Р°РіСЂСѓР·РєР° Рё Р°СѓРґРёС‚ РґРѕРіРѕРІРѕСЂР°", desc: "Р®СЂРёСЃС‚ РїСЂРѕРІРµСЂСЏРµС‚ СѓСЃР»РѕРІРёСЏ" },
  { id: 3, title: "РЎС‚СЂР°С‚РµРіРёСЏ Рё РґРѕРєСѓРјРµРЅС‚С‹", desc: "Р¤РѕСЂРјРёСЂСѓРµРј РїР°РєРµС‚ РІ Р±Р°РЅРє" },
  { id: 4, title: "Р’С‹РїР»Р°С‚Р° РЅР° РєР°СЂС‚Сѓ", desc: "Р”РµРЅСЊРіРё РїСЂРёС…РѕРґСЏС‚ РІР°Рј" },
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

// Safely formats a date string. Returns "РЎРµРіРѕРґРЅСЏ" for empty/invalid values so
// rendering never throws on a missing or malformed timestamp from the API.
function formatDate(value?: string | null): string {
  if (value === null || value === undefined || value === "") return "РЎРµРіРѕРґРЅСЏ";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "РЎРµРіРѕРґРЅСЏ";
  try {
    return date.toLocaleDateString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return "РЎРµРіРѕРґРЅСЏ";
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
    contract: "Р”РѕРіРѕРІРѕСЂ",
    passport: "РџР°СЃРїРѕСЂС‚",
    insurance: "РЎС‚СЂР°С…РѕРІР°РЅРёРµ",
    statement: "Р—Р°СЏРІР»РµРЅРёРµ",
    other: "Р”РѕРєСѓРјРµРЅС‚",
  };
  return map[value] ?? value;
}

// Never returns undefined: falls back to the raw value, then to a generic label.
function creditTypeLabel(value: unknown): string {
  if (typeof value === "string" && value in CREDIT_TYPE_LABELS) {
    return CREDIT_TYPE_LABELS[value as CreditType];
  }
  if (typeof value === "string" && value) return value;
  return "РљСЂРµРґРёС‚";
}

// Never returns undefined for an unknown status key.
function statusLabel(value: unknown): string {
  if (typeof value === "string" && value in STATUS_LABELS) {
    return STATUS_LABELS[value];
  }
  if (typeof value === "string" && value) return value;
  return "Р’ СЂР°Р±РѕС‚Рµ";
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
        {/* Logo only вЂ” no link back to "/", to avoid a redirect loop */}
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
              <span className="hidden sm:inline">Р’С‹Р№С‚Рё</span>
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
          Р”Р°РЅРЅС‹Рµ Р·Р°С‰РёС‰РµРЅС‹ РїРѕ 152-Р¤Р—
        </p>
        <p className="mt-2 text-slate-400 text-xs">
          В© {new Date().getFullYear()} Vernicredit. 0 в‚Ѕ РїСЂРµРґРѕРїР»Р°С‚С‹ вЂ” РєРѕРјРёСЃСЃРёСЏ С‚РѕР»СЊРєРѕ РїРѕСЃР»Рµ Р·Р°С‡РёСЃР»РµРЅРёСЏ СЃСЂРµРґСЃС‚РІ Р±Р°РЅРєРѕРј.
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
  // "register" opens the registration tab first; anything else shows "Р’С…РѕРґ".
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
      throw new Error("РќРµ СѓРґР°Р»РѕСЃСЊ Р·Р°РіСЂСѓР·РёС‚СЊ РїСЂРѕС„РёР»СЊ.");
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
            Р›РёС‡РЅС‹Р№ РєР°Р±РёРЅРµС‚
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
              <span className="text-sm text-slate-500">РљР°Рє Рє РІР°Рј РѕР±СЂР°С‰Р°С‚СЊСЃСЏ?</span>
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Р’Р°С€Рµ РёРјСЏ"
                className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
              <button
                type="button"
                onClick={saveName}
                disabled={!nameDraft.trim()}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] border border-slate-200 rounded-xl px-3 py-1.5 hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Check className="w-4 h-4" />
                РЎРѕС…СЂР°РЅРёС‚СЊ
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
            РќРѕРІР°СЏ Р·Р°СЏРІРєР°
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
        />
      )}

      {busy && (
        <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> РћР±СЂР°Р±РѕС‚РєР°вЂ¦
        </p>
      )}

      {/* Step 3 onboarding overlay: shown once for a freshly registered user. */}
      {showWelcome && <WelcomeOnboarding channel={queryChannel} onClose={closeWelcome} />}

      {/* Deferred PWA install popup (browser only, 12s delay, once per user). */}
      <InstallPopup canInstallApp={canInstallApp} onInstallApp={promptInstallApp} />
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
      title: "Р—Р°РіСЂСѓР·РєР° РґРѕРіРѕРІРѕСЂР°",
      desc: "РїСЂРёРєСЂРµРїРёС‚Рµ С„РѕС‚Рѕ РёР»Рё PDF СЃС‚СЂР°РЅРёС† РєСЂРµРґРёС‚Р° РґР»СЏ С‚РѕС‡РЅРѕРіРѕ СЂР°СЃС‡С‘С‚Р°.",
    },
    {
      Icon: Clock,
      title: "РђСѓРґРёС‚ СЋСЂРёСЃС‚Р° Р·Р° 15 РјРёРЅСѓС‚",
      desc: "РїСЂРѕРІРµСЂРёРј СѓСЃР»РѕРІРёСЏ Р±Р°РЅРєР° Рё РїРѕРґРіРѕС‚РѕРІРёРј РїР»Р°РЅ РІРѕР·РІСЂР°С‚Р°.",
    },
    {
      Icon: MessageSquare,
      title: "Р§Р°С‚ СЃ РјРµРЅРµРґР¶РµСЂРѕРј",
      desc: "РѕР±С‰Р°Р№С‚РµСЃСЊ РїСЂСЏРјРѕ РІ РєР°Р±РёРЅРµС‚Рµ, РІ Telegram РёР»Рё MAX.",
    },
    {
      Icon: Wallet,
      title: "Р”РѕРєСѓРјРµРЅС‚С‹ Рё РІС‹РїР»Р°С‚Р°",
      desc: "СЃРєР°С‡РёРІР°Р№С‚Рµ РіРѕС‚РѕРІС‹Рµ РїСЂРµС‚РµРЅР·РёРё Рё СЃР»РµРґРёС‚Рµ Р·Р° СЃС‚Р°С‚СѓСЃРѕРј РґРѕ Р·Р°С‡РёСЃР»РµРЅРёСЏ РґРµРЅРµРі.",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-3">
      <div className="relative max-w-md w-full bg-white rounded-3xl p-5 sm:p-6 shadow-2xl animate-modal-pop">
        {/* Header: "РЁР°Рі 3 РёР· 3" + step indicator with the 3rd bar active. */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
            РЁР°Рі 3 РёР· 3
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
            Р”РѕР±СЂРѕ РїРѕР¶Р°Р»РѕРІР°С‚СЊ РІ Р›РёС‡РЅС‹Р№ РєР°Р±РёРЅРµС‚!
          </h2>
          <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
            Р’Р°С€Р° Р·Р°СЏРІРєР° СѓР¶Рµ СЃРѕР·РґР°РЅР°. Р—РґРµСЃСЊ РІС‹ РїРѕР»РЅРѕСЃС‚СЊСЋ РєРѕРЅС‚СЂРѕР»РёСЂСѓРµС‚Рµ РІРѕР·РІСЂР°С‚ СЃСЂРµРґСЃС‚РІ:
          </p>
          {channel && (
            <p className="text-xs text-slate-400 mt-1.5">
              Р’С‹ РІС‹Р±СЂР°Р»Рё СЃРІСЏР·СЊ С‡РµСЂРµР· {channel === "max" ? "MAX" : "Telegram"} вЂ” РјС‹ РїСЂРѕРґРѕР»Р¶РёРј
              РѕР±С‰РµРЅРёРµ С‚Р°Рј Р¶Рµ.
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
                <span className="font-semibold text-[rgb(6,25,69)]">{title}</span> вЂ” {desc}
              </p>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className={`${PRIMARY_BTN} w-full`}
        >
          РџРѕРЅСЏС‚РЅРѕ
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
  // "Р’С…РѕРґ" opens first by default; "Р РµРіРёСЃС‚СЂР°С†РёСЏ" only if the URL asked for it.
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
            <p className="font-semibold text-sm">Р’Р°С€ РїСЂРµРґРІР°СЂРёС‚РµР»СЊРЅС‹Р№ СЂР°СЃС‡С‘С‚ РіРѕС‚РѕРІ</p>
            <p className="text-xs mt-0.5 text-emerald-900/80 leading-relaxed">
              РћС‚РєСЂРѕР№С‚Рµ РєР°Р±РёРЅРµС‚, С‡С‚РѕР±С‹ Р·Р°РіСЂСѓР·РёС‚СЊ РґРѕРіРѕРІРѕСЂ Рё РїРѕР»СѓС‡РёС‚СЊ РїР»Р°РЅ РІРѕР·РІСЂР°С‚Р°.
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
                "Р’РѕР№РґРёС‚Рµ РїРѕ Email РЅРёР¶Рµ, Р° Р·Р°С‚РµРј РїСЂРёРІСЏР¶РёС‚Рµ Telegram РІ СЂР°Р·РґРµР»Рµ В«РЎРІСЏР·СЊ СЃ РјРµРЅРµРґР¶РµСЂРѕРјВ».",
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
                "Р’РѕР№РґРёС‚Рµ РїРѕ Email РЅРёР¶Рµ, Р° Р·Р°С‚РµРј РїСЂРёРІСЏР¶РёС‚Рµ MAX РІ СЂР°Р·РґРµР»Рµ В«РЎРІСЏР·СЊ СЃ РјРµРЅРµРґР¶РµСЂРѕРјВ».",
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

        {/* Tabs: Р’С…РѕРґ first and active by default, Р РµРіРёСЃС‚СЂР°С†РёСЏ second. */}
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
            Р’С…РѕРґ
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
            Р РµРіРёСЃС‚СЂР°С†РёСЏ
          </button>
        </div>

        <h2 className={`text-xl mb-5 ${HEADING}`}>
          {tab === "register" ? "РЎРѕР·РґР°С‚СЊ Р»РёС‡РЅС‹Р№ РєР°Р±РёРЅРµС‚" : "Р’С…РѕРґ РІ РєР°Р±РёРЅРµС‚"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {tab === "register" && (
            <Field label="РРјСЏ">
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="РРІР°РЅ РРІР°РЅРѕРІ"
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

          <Field label="РџР°СЂРѕР»СЊ">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="РњРёРЅРёРјСѓРј 8 СЃРёРјРІРѕР»РѕРІ"
              autoComplete={tab === "register" ? "new-password" : "current-password"}
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
            {password.length > 0 && !passwordValid && (
              <p className="text-xs text-rose-600 mt-1.5">
                РџР°СЂРѕР»СЊ РґРѕР»Р¶РµРЅ СЃРѕРґРµСЂР¶Р°С‚СЊ РјРёРЅРёРјСѓРј 8 СЃРёРјРІРѕР»РѕРІ.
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
                РЇ СЃРѕРіР»Р°СЃРµРЅ РЅР° РѕР±СЂР°Р±РѕС‚РєСѓ РїРµСЂСЃРѕРЅР°Р»СЊРЅС‹С… РґР°РЅРЅС‹С… РІ СЃРѕРѕС‚РІРµС‚СЃС‚РІРёРё СЃ 152-Р¤Р— Рё
                РїСЂРёРЅРёРјР°СЋ СѓСЃР»РѕРІРёСЏ СЃРµСЂРІРёСЃР°.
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
                {tab === "register" ? "РЎРѕР·РґР°С‘Рј РєР°Р±РёРЅРµС‚вЂ¦" : "Р’С…РѕРґРёРјвЂ¦"}
              </span>
            ) : tab === "register" ? (
              "РЎРѕР·РґР°С‚СЊ РєР°Р±РёРЅРµС‚"
            ) : (
              "Р’РѕР№С‚Рё"
            )}
          </button>

          <p className="flex items-center justify-center gap-2 text-xs text-slate-500 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
            Р”Р°РЅРЅС‹Рµ Р·Р°С‰РёС‰РµРЅС‹ РїРѕ 152-Р¤Р—, Р±РµР· РїРµСЂРµРґР°С‡Рё С‚СЂРµС‚СЊРёРј Р»РёС†Р°Рј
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
    "РќРµ СѓРґР°Р»РѕСЃСЊ РІС‹РїРѕР»РЅРёС‚СЊ РґРµР№СЃС‚РІРёРµ. РџСЂРѕРІРµСЂСЊС‚Рµ РґР°РЅРЅС‹Рµ Рё РїРѕРїСЂРѕР±СѓР№С‚Рµ СЃРЅРѕРІР°.",
  );
}


// ---- Scenario B: authenticated dashboard ----

// ---- In-cabinet application creation form (no redirect to the home page) ----

const CREATION_BANKS = [
  "Рў-Р‘Р°РЅРє",
  "РЎР±РµСЂР±Р°РЅРє",
  "Р’РўР‘",
  "РђР»СЊС„Р°-Р‘Р°РЅРє",
  "Р“Р°Р·РїСЂРѕРјР±Р°РЅРє",
  "Р”СЂСѓРіРѕР№ Р±Р°РЅРє",
];

const CREATION_OPTIONS: {
  value: CreditType;
  label: string;
  minPct: number;
  maxPct: number;
  Icon: typeof Home;
}[] = [
  { value: "auto", label: "РђРІС‚РѕРєСЂРµРґРёС‚", minPct: 8, maxPct: 18, Icon: Home },
  { value: "consumer", label: "РџРѕС‚СЂРµР±РёС‚РµР»СЊСЃРєРёР№", minPct: 6, maxPct: 16, Icon: FileText },
  { value: "card", label: "РљР°СЂС‚Р°", minPct: 6, maxPct: 16, Icon: ShieldCheck },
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
          <h2 className={`text-xl ${HEADING}`}>РЎРѕР·РґР°С‚СЊ Р·Р°СЏРІРєСѓ РЅР° РІРѕР·РІСЂР°С‚</h2>
          <p className="text-slate-500 text-sm mt-0.5">
            Р’С‹Р±РµСЂРёС‚Рµ РєСЂРµРґРёС‚, СѓРєР°Р¶РёС‚Рµ Р±Р°РЅРє Рё СЃСѓРјРјСѓ вЂ” СЂР°СЃС‡С‘С‚ РїРѕСЏРІРёС‚СЃСЏ СЃСЂР°Р·Сѓ.
          </p>
        </div>
      </div>

      <p className="text-sm font-medium text-slate-700 mb-2">РўРёРї РєСЂРµРґРёС‚Р°</p>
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
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Р‘Р°РЅРє</span>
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
            РЎСѓРјРјР° РєСЂРµРґРёС‚Р°
          </span>
          <input
            type="number"
            min={50000}
            step={10000}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value) || 0)}
            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
          />
          <span className="block text-xs text-slate-400 mt-1">РњРёРЅРёРјСѓРј 50 000 в‚Ѕ</span>
        </label>
      </div>

      <div className={`${EMERALD_PANEL} rounded-xl p-4 mb-5`}>
        <p className="text-xs font-medium text-emerald-800/80 mb-1">
          РџСЂРµРґРІР°СЂРёС‚РµР»СЊРЅР°СЏ РІРёР»РєР° РІРѕР·РІСЂР°С‚Р° ({option.minPct}вЂ“{option.maxPct}%)
        </p>
        <p className="text-2xl font-extrabold">
          {formatRub(rangeMin)} вЂ“ {formatRub(rangeMax)} в‚Ѕ
        </p>
        <p className="text-xs text-emerald-900/70 mt-1">
          РС‚РѕРіРѕРІР°СЏ СЃСѓРјРјР° Р·Р°РІРёСЃРёС‚ РѕС‚ СѓСЃР»РѕРІРёР№ Р±Р°РЅРєР° Рё СЂРµР·СѓР»СЊС‚Р°С‚РѕРІ Р°СѓРґРёС‚Р° РґРѕРіРѕРІРѕСЂР°.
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
            РЎРѕР·РґР°С‘Рј Р·Р°СЏРІРєСѓвЂ¦
          </>
        ) : (
          <>
            <Upload className="w-4 h-4" />
            РЎРѕР·РґР°С‚СЊ Р·Р°СЏРІРєСѓ Рё РїРµСЂРµР№С‚Рё Рє Р·Р°РіСЂСѓР·РєРµ РґРѕРіРѕРІРѕСЂР°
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
      <h2 className={`text-xl ${HEADING} mb-2`}>РЈ РІР°СЃ РїРѕРєР° РЅРµС‚ Р·Р°СЏРІРѕРє</h2>
      <p className="text-slate-500 text-sm max-w-md mx-auto mb-6">
        РќР°С‡РЅРёС‚Рµ СЃ СЌРєСЃРїСЂРµСЃСЃ-СЂР°СЃС‡С‘С‚Р° РЅР° РіР»Р°РІРЅРѕР№ СЃС‚СЂР°РЅРёС†Рµ вЂ” РјС‹ РїРѕРґРіРѕС‚РѕРІРёРј РІРёР»РєСѓ РІРѕР·РІСЂР°С‚Р° Рё
        РїСЂРѕРІРµРґС‘Рј РІР°СЃ РїРѕ РІСЃРµРј СЌС‚Р°РїР°Рј РґРµР»Р°.
      </p>
      <Link href="/" className={`inline-flex ${PRIMARY_BTN}`}>
        Р Р°СЃСЃС‡РёС‚Р°С‚СЊ РІРѕР·РІСЂР°С‚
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
}) {
  // Defensive: the parent may momentarily pass a non-array during state churn.
  const safeApps = Array.isArray(applications) ? applications : [];

  const [tab, setTab] = useState<CabinetTab>("chat");

  // Default tab is the chat; other tabs are reachable without applications.
  const tabs: { id: CabinetTab; label: string; short: string; Icon: typeof MessageSquare }[] = [
    { id: "chat", label: "Р§Р°С‚ СЃ РјРµРЅРµРґР¶РµСЂРѕРј", short: "Р§Р°С‚", Icon: MessageSquare },
    { id: "case", label: "Р”РµР»Рѕ Рё РґРѕРєСѓРјРµРЅС‚С‹", short: "Р”РµР»Рѕ", Icon: FolderOpen },
    { id: "profile", label: "Р›РёС‡РЅС‹Рµ РЅР°СЃС‚СЂРѕР№РєРё", short: "РџСЂРѕС„РёР»СЊ", Icon: UserCog },
  ];

  return (
    <div className="pb-20 lg:pb-0">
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
            <Icon className="w-4 h-4" />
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
        />
      )}

      {tab === "case" && (
        <CaseDocumentsTab
          applications={safeApps}
          onUpload={onUpload}
          onSubmit={onSubmit}
          onError={onError}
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
        />
      )}

      {/* Mobile bottom tab bar */}
      <nav
        className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 grid grid-cols-3 lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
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
            <Icon className="w-5 h-5" />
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
}: {
  user: User;
  applications: Application[];
  onProfileUpdate: (updated: User) => void;
  onUpload: (applicationId: number, file: File) => Promise<ApplicationDocument>;
  onError: (message: string) => void;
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
      setLocalError("РЎРЅР°С‡Р°Р»Р° СЃРѕР·РґР°Р№С‚Рµ Р·Р°СЏРІРєСѓ вЂ” С‚РѕРіРґР° РјРµРЅРµРґР¶РµСЂ РїРѕРґРєР»СЋС‡РёС‚СЃСЏ Рє С‡Р°С‚Сѓ.");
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
      setLocalError("РЎРЅР°С‡Р°Р»Р° СЃРѕР·РґР°Р№С‚Рµ Р·Р°СЏРІРєСѓ, С‡С‚РѕР±С‹ РїСЂРёРєСЂРµРїРёС‚СЊ СЃС‚СЂР°РЅРёС†С‹ РґРѕРіРѕРІРѕСЂР°.");
      return;
    }
    setAttaching(true);
    setLocalError("");
    try {
      await onUpload(activeApp.id, file);
      const systemMessage = await sendApplicationMessage(
        activeApp.id,
        `РџСЂРёРєСЂРµРїРёР» С„Р°Р№Р»: ${file.name}`,
      );
      if (systemMessage && typeof systemMessage === "object") {
        setMessages((prev) => [...prev, systemMessage]);
      }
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
      setLocalError("РЎРЅР°С‡Р°Р»Р° СЃРѕР·РґР°Р№С‚Рµ Р·Р°СЏРІРєСѓ, С‡С‚РѕР±С‹ Р·Р°РїРёСЃР°С‚СЊ РіРѕР»РѕСЃРѕРІРѕРµ.");
      return;
    }
    setAttaching(true);
    setLocalError("");
    try {
      await onUpload(activeApp.id, file);
      const systemMessage = await sendApplicationMessage(
        activeApp.id,
        "РћС‚РїСЂР°РІРёР» РіРѕР»РѕСЃРѕРІРѕРµ СЃРѕРѕР±С‰РµРЅРёРµ",
      );
      if (systemMessage && typeof systemMessage === "object") {
        setMessages((prev) => [...prev, systemMessage]);
      }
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
    } catch (err: unknown) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setCallbackSending(false);
    }
  };


  return (
    <div className="grid lg:grid-cols-3 gap-6 lg:gap-8 items-start">
      {/* Chat column */}
      <div className="lg:col-span-2">
        <div className={`${CARD} flex flex-col h-[70vh] lg:h-[76vh] overflow-hidden`}>
          {/* Chat header */}
          <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-200/80">
            <span className="relative shrink-0">
              <span className="w-11 h-11 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center font-bold">
                Рђ
              </span>
              <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
            </span>
            <div className="min-w-0">
              <p className={`text-base ${HEADING}`}>РђР»РёРЅР°</p>
              <p className="text-xs text-slate-500 truncate">
                СЋСЂРёСЃС‚-РєРѕРѕСЂРґРёРЅР°С‚РѕСЂ Vernicredit В· РЅР° СЃРІСЏР·Рё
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
              Р—РґСЂР°РІСЃС‚РІСѓР№С‚Рµ! РњРµРЅСЏ Р·РѕРІСѓС‚ РђР»РёРЅР°, СЏ РІР°С€ СЋСЂРёСЃС‚-РєРѕРѕСЂРґРёРЅР°С‚РѕСЂ Vernicredit.
              Р§С‚РѕР±С‹ С‚РѕС‡РЅРѕ СЂР°СЃСЃС‡РёС‚Р°С‚СЊ РІРѕР·РІСЂР°С‚, РїСЂРёРєСЂРµРїРёС‚Рµ, РїРѕР¶Р°Р»СѓР№СЃС‚Р°, СЃС‚СЂР°РЅРёС†С‹ РґРѕРіРѕРІРѕСЂР°,
              РЅР°РїРёС€РёС‚Рµ РґРµС‚Р°Р»Рё РІР°С€РµР№ СЃРёС‚СѓР°С†РёРё СЃР»РѕРІР°РјРё РёР»Рё Р·Р°РїРёС€РёС‚Рµ РіРѕР»РѕСЃРѕРІРѕРµ СЃРѕРѕР±С‰РµРЅРёРµ вЂ”
              СЂР°Р·Р±РµСЂС‘РјСЃСЏ РІРјРµСЃС‚Рµ.
            </ChatBubble>

            {/* Inline name card: only while the profile has no full_name */}
            {!displayName && !nameCardDismissed && (
              <div className="rounded-2xl border border-[#1D4ED8]/25 bg-white p-4 shadow-sm">
                <p className="font-semibold text-[rgb(6,25,69)] mb-1">
                  РљР°Рє Рє РІР°Рј РѕР±СЂР°С‰Р°С‚СЊСЃСЏ?
                </p>
                <p className="text-xs text-slate-500 mb-3">
                  РЈРєР°Р¶РёС‚Рµ РёРјСЏ вЂ” С‚Р°Рє Рє РІР°Рј Р±СѓРґРµС‚ РѕР±СЂР°С‰Р°С‚СЊСЃСЏ РјРµРЅРµРґР¶РµСЂ, Рё РѕРЅРѕ РїРѕСЏРІРёС‚СЃСЏ РІ
                  СЂР°Р·РґРµР»Рµ В«Р›РёС‡РЅС‹Рµ РЅР°СЃС‚СЂРѕР№РєРёВ».
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder="РќР°РїСЂРёРјРµСЂ, РРІР°РЅ"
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
                      РЎРѕС…СЂР°РЅРёС‚СЊ
                    </button>
                    <button
                      type="button"
                      onClick={() => setNameCardDismissed(true)}
                      className="rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold px-4 py-2.5 hover:bg-slate-50 transition-colors"
                    >
                      РџРѕР·Р¶Рµ
                    </button>
                  </div>
                </div>
              </div>
            )}

            {loading && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" /> Р—Р°РіСЂСѓР¶Р°РµРј РёСЃС‚РѕСЂРёСЋвЂ¦
              </div>
            )}

            {messages.map((m) => (
              <ChatBubble key={m.id} side={m.sender_id === user.id ? "user" : "manager"}>
                {m.text}
              </ChatBubble>
            ))}

            {callbackDone && (
              <ChatBubble side="manager">
                РћС‚Р»РёС‡РЅРѕ! Р—Р°РїРёСЃР°Р» РЅРѕРјРµСЂ вЂ” РїРµСЂРµР·РІРѕРЅРёРј РІ Р±Р»РёР¶Р°Р№С€РµРµ РІСЂРµРјСЏ.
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
                    Р–РґСѓ Р·РІРѕРЅРєР°
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCallback(false)}
                    className="rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold px-3 py-2.5 hover:bg-slate-50 transition-colors"
                  >
                    РћС‚РјРµРЅР°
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
                title="Р—Р°РєР°Р·Р°С‚СЊ Р·РІРѕРЅРѕРє"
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
                title="РџСЂРёРєСЂРµРїРёС‚СЊ С„РѕС‚Рѕ/PDF РґРѕРіРѕРІРѕСЂР°"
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
                title="Р—Р°РїРёСЃР°С‚СЊ РіРѕР»РѕСЃРѕРІРѕРµ"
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
                placeholder="РќР°РїРёС€РёС‚Рµ СЃРѕРѕР±С‰РµРЅРёРµвЂ¦"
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

      {/* Side column */}
      <div className="space-y-6">
        <ManagerAboutCard />
        <TermsCard />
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
            Р’Р°С€ РїРµСЂСЃРѕРЅР°Р»СЊРЅС‹Р№ РјРµРЅРµРґР¶РµСЂ РЅР° СЃРІСЏР·Рё Рё РІРµРґС‘С‚ РґРµР»Рѕ РѕС‚ Р°СѓРґРёС‚Р° РґРѕ РІС‹РїР»Р°С‚С‹.
          </p>
        </div>
      </div>

      <h3 className={`text-lg ${HEADING} mb-1`}>Р’Р°С€ СЋСЂРёСЃС‚-РєРѕРѕСЂРґРёРЅР°С‚РѕСЂ</h3>
      <p className="text-slate-500 text-sm mb-4">
        Р’СЃРµ РґРѕРєСѓРјРµРЅС‚С‹, СЂР°СЃС‡С‘С‚С‹ Рё РІРѕРїСЂРѕСЃС‹ РґРѕСЃС‚СѓРїРЅС‹ РїСЂСЏРјРѕ Р·РґРµСЃСЊ Рё РґСѓР±Р»РёСЂСѓСЋС‚СЃСЏ РЅР° РІР°С€Сѓ РїРѕС‡С‚Сѓ.
      </p>

      <ul className="space-y-2 text-sm text-slate-600">
        <li className="flex items-start gap-2">
          <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          РћС‚РІРµС‚ РЅР° СЃРѕРѕР±С‰РµРЅРёРµ РІ С‚РµС‡РµРЅРёРµ 15 РјРёРЅСѓС‚ РІ СЂР°Р±РѕС‡РµРµ РІСЂРµРјСЏ
        </li>
        <li className="flex items-start gap-2">
          <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          РђСѓРґРёС‚ РґРѕРіРѕРІРѕСЂР° Рё СЃС‚СЂР°С‚РµРіРёСЏ РІРѕР·РІСЂР°С‚Р° вЂ” Р±РµСЃРїР»Р°С‚РЅРѕ
        </li>
        <li className="flex items-start gap-2">
          <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          РЎРІСЏР·СЊ РІ РєР°Р±РёРЅРµС‚Рµ, РїРѕ Email, РІ Telegram Рё MAX
        </li>
      </ul>
    </div>
  );
}


// ---- Tab 2: case & documents ----

// Items a full legal audit expects the client to provide.
const AUDIT_CHECKLIST = [
  { key: "title", label: "РўРёС‚СѓР»СЊРЅС‹Р№ Р»РёСЃС‚ РґРѕРіРѕРІРѕСЂР°" },
  { key: "terms", label: "РРЅРґРёРІРёРґСѓР°Р»СЊРЅС‹Рµ СѓСЃР»РѕРІРёСЏ" },
  { key: "insurance", label: "Р—Р°СЏРІР»РµРЅРёРµ / РїРѕР»РёСЃ СЃС‚СЂР°С…РѕРІР°РЅРёСЏ" },
];

function CaseDocumentsTab({
  applications,
  onUpload,
  onSubmit,
  onError,
}: {
  applications: Application[];
  onUpload: (applicationId: number, file: File) => Promise<ApplicationDocument>;
  onSubmit: (applicationId: number) => Promise<Application>;
  onError: (message: string) => void;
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

  if (!active) {
    return <EmptyState />;
  }

  // Smoothly scroll to the document upload zone.
  const scrollToUpload = () => {
    uploadAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // A checklist item is "done" when at least one matching document exists.
  const hasDocMatching = (needle: string) =>
    (active.documents ?? []).some((d) =>
      `${d.doc_type}`.toLowerCase().includes(needle),
    );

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
                {creditTypeLabel(app.credit_type)} В· Р·Р°СЏРІРєР° в„–{app.id}
              </button>
            ))}
          </div>
        )}

        <ActiveApplicationCard application={active} onStatusClick={scrollToUpload} />
        <StageTracker status={active.status} />

        {/* Audit checklist */}
        <div className={`${CARD} p-5 sm:p-6`}>
          <h3 className={`text-lg ${HEADING} mb-1`}>Р§РµРіРѕ РЅРµ С…РІР°С‚Р°РµС‚ РґР»СЏ РїРѕР»РЅРѕРіРѕ Р°СѓРґРёС‚Р°</h3>
          <p className="text-slate-500 text-sm mb-4">
            РџСЂРёРєСЂРµРїРёС‚Рµ СЌС‚Рё СЃС‚СЂР°РЅРёС†С‹, С‡С‚РѕР±С‹ СЋСЂРёСЃС‚ РїРѕРґРіРѕС‚РѕРІРёР» С‚РѕС‡РЅС‹Р№ РїР»Р°РЅ РІРѕР·РІСЂР°С‚Р°.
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
          />
        </div>
      </div>

      {/* Side column */}
      <div className="space-y-6">
        <CaseStrategyCard status={active.status} />
        <TermsCard />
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
        <h3 className={`text-lg ${HEADING}`}>РЎС‚СЂР°С‚РµРіРёСЏ РІРѕР·РІСЂР°С‚Р°</h3>
      </div>
      <p className="text-slate-500 text-sm mb-4">
        Р®СЂРёСЃС‚ РїРѕРґР±РµСЂС‘С‚ РѕСЃРЅРѕРІР°РЅРёСЏ РґР»СЏ РІРѕР·РІСЂР°С‚Р° Рё СЃРѕРіР»Р°СЃСѓРµС‚ С€Р°РіРё СЃ Р±Р°РЅРєРѕРј.
      </p>
      <div className={`${EMERALD_PANEL} rounded-xl px-4 py-3 text-sm font-medium`}>
        РўРµРєСѓС‰РёР№ СЌС‚Р°Рї: {statusLabel(status)}
      </div>
      <ul className="mt-4 space-y-2 text-sm text-slate-600">
        <li className="flex items-start gap-2">
          <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          РљРѕРјРёСЃСЃРёСЋ РІС‹ РїР»Р°С‚РёС‚Рµ С‚РѕР»СЊРєРѕ РїРѕСЃР»Рµ Р·Р°С‡РёСЃР»РµРЅРёСЏ СЃСЂРµРґСЃС‚РІ Р±Р°РЅРєРѕРј
        </li>
        <li className="flex items-start gap-2">
          <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          РќРёРєР°РєРёС… РїСЂРµРґРѕРїР»Р°С‚ Р·Р° СЂР°Р±РѕС‚Сѓ РїРѕ РІР°С€РµРјСѓ РґРµР»Сѓ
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
            {creditTypeLabel(application.credit_type)} В· Р·Р°СЏРІРєР° в„–{application.id}
          </p>
        </div>
        {/* Clickable status badge: scrolls to the document upload zone. */}
        <button
          type="button"
          onClick={onStatusClick}
          title="РџРµСЂРµР№С‚Рё Рє Р·Р°РіСЂСѓР·РєРµ РґРѕРєСѓРјРµРЅС‚РѕРІ"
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
          <p className="text-xs text-slate-500 mb-1">РЎСѓРјРјР° РєСЂРµРґРёС‚Р°</p>
          <p className={`text-lg ${HEADING}`}>{formatRub(application.loan_amount)} в‚Ѕ</p>
        </div>
        <div className="rounded-xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-500 mb-1">Р”Р°С‚Р° Р·Р°СЏРІРєРё</p>
          <p className={`text-lg ${HEADING}`}>{formatDate(application.created_at)}</p>
        </div>
      </div>

      <div className={`${EMERALD_PANEL} rounded-xl p-4`}>
        <p className="text-xs font-medium text-emerald-800/80 mb-1">
          РџСЂРµРґРІР°СЂРёС‚РµР»СЊРЅР°СЏ РІРёР»РєР° РІРѕР·РІСЂР°С‚Р°
        </p>
        <p className="text-2xl font-extrabold">
          {formatRub(application.pre_return_min)} вЂ“ {formatRub(application.pre_return_max)} в‚Ѕ
        </p>
        <p className="text-xs text-emerald-900/70 mt-1">
          РС‚РѕРіРѕРІР°СЏ СЃСѓРјРјР° Р·Р°РІРёСЃРёС‚ РѕС‚ СѓСЃР»РѕРІРёР№ Р±Р°РЅРєР° Рё СЂРµР·СѓР»СЊС‚Р°С‚РѕРІ Р°СѓРґРёС‚Р° РґРѕРіРѕРІРѕСЂР°.
        </p>
      </div>
    </div>
  );
}

function StageTracker({ status }: { status: string }) {
  const currentStage = stageForStatus(status);

  return (
    <div className={`${CARD} p-5 sm:p-7`}>
      <h3 className={`text-lg ${HEADING} mb-5`}>Р­С‚Р°РїС‹ РґРµР»Р°</h3>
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


// ---- Document upload / download block ----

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
      setLocalError("Р Р°Р·СЂРµС€РµРЅС‹ С‚РѕР»СЊРєРѕ С„Р°Р№Р»С‹ PDF, JPG Рё PNG.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setLocalError("Р¤Р°Р№Р» РїСЂРµРІС‹С€Р°РµС‚ Р»РёРјРёС‚ 15 РњР‘.");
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
      <h3 className={`text-lg ${HEADING} mb-1`}>Р—Р°РіСЂСѓР·РєР° СЃС‚СЂР°РЅРёС† РґРѕРіРѕРІРѕСЂР°</h3>
      <p className="text-slate-500 text-sm mb-5">
        РџСЂРёРєСЂРµРїРёС‚Рµ С„РѕС‚РѕРіСЂР°С„РёРё РёР»Рё СЃРєР°РЅ РґРѕРіРѕРІРѕСЂР° вЂ” СЋСЂРёСЃС‚ РїСЂРѕРІРµСЂРёС‚ СѓСЃР»РѕРІРёСЏ Рё РїРѕРґРіРѕС‚РѕРІРёС‚ РїР»Р°РЅ
        РІРѕР·РІСЂР°С‚Р°.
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
            <p className="font-medium text-sm">Р—Р°РіСЂСѓР¶Р°РµРј С„Р°Р№Р»вЂ¦</p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <span className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mb-3">
              <Upload className="w-6 h-6 text-[#1D4ED8]" />
            </span>
            <p className="font-semibold text-[rgb(6,25,69)]">
              РџРµСЂРµС‚Р°С‰РёС‚Рµ С„Р°Р№Р» СЃСЋРґР° РёР»Рё РЅР°Р¶РјРёС‚Рµ РґР»СЏ РІС‹Р±РѕСЂР°
            </p>
            <p className="text-xs text-slate-500 mt-1.5">PDF, JPG РёР»Рё PNG В· РґРѕ 15 РњР‘</p>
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
        РЎРґРµР»Р°С‚СЊ С„РѕС‚Рѕ СЃС‚СЂР°РЅРёС†С‹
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
                  {docTypeLabel(doc.doc_type)} В· С„Р°Р№Р» в„–{doc.id}
                </p>
                <p className="text-xs text-slate-500">Р—Р°РіСЂСѓР¶РµРЅ {formatDate(doc.created_at)}</p>
              </div>
              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-1 shrink-0">
                {doc.status === "uploaded"
                  ? "Р—Р°РіСЂСѓР¶РµРЅ"
                  : typeof doc.status === "string" && doc.status
                    ? doc.status
                    : "Р—Р°РіСЂСѓР¶РµРЅ"}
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
              РћС‚РїСЂР°РІР»СЏРµРј РїР°РєРµС‚ РґРѕРєСѓРјРµРЅС‚РѕРІвЂ¦
            </div>
          ) : submitted ? (
            <div className="w-full flex items-start gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3.5 text-sm font-medium">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Р”РѕРєСѓРјРµРЅС‚С‹ РїРµСЂРµРґР°РЅС‹ СЋСЂРёСЃС‚Сѓ вЂў Р—Р°СЏРІРєР° РІР·СЏС‚Р° РІ Р°СѓРґРёС‚ (РѕС‚РІРµС‚ РІ С‚РµС‡РµРЅРёРµ 15 РјРёРЅСѓС‚)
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
                ? "РћС‚РїСЂР°РІРёС‚СЊ РѕР±РЅРѕРІР»С‘РЅРЅС‹Р№ РїР°РєРµС‚ РЅР° РїСЂРѕРІРµСЂРєСѓ"
                : "РћС‚РїСЂР°РІРёС‚СЊ РґРѕРєСѓРјРµРЅС‚С‹ РЅР° РїСЂРѕРІРµСЂРєСѓ СЋСЂРёСЃС‚Сѓ"}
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
}: {
  user: User;
  applications: Application[];
  onProfileUpdate: (updated: User) => void;
  onError: (message: string) => void;
  onRequestNotifications: () => Promise<void>;
  onInstallApp: () => Promise<void>;
  canInstallApp: boolean;
  pushPermission: NotificationPermission;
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
          <h3 className={`text-lg ${HEADING} mb-1`}>Р›РёС‡РЅС‹Рµ РґР°РЅРЅС‹Рµ</h3>
          <p className="text-slate-500 text-sm mb-5">
            РўР°Рє Рє РІР°Рј РѕР±СЂР°С‰Р°РµС‚СЃСЏ РјРµРЅРµРґР¶РµСЂ, Рё РЅР° СЌС‚Рё РєРѕРЅС‚Р°РєС‚С‹ РїСЂРёС…РѕРґСЏС‚ СЃС‚Р°С‚СѓСЃС‹ РїРѕ РґРµР»Сѓ.
          </p>

          <div className="space-y-4">
            <label className="block">
              <span className="block text-sm font-medium text-slate-700 mb-1.5">РРјСЏ / Р¤РРћ</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="РљР°Рє Рє РІР°Рј РѕР±СЂР°С‰Р°С‚СЊСЃСЏ?"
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
              <span className="block text-sm font-medium text-slate-700 mb-1.5">РўРµР»РµС„РѕРЅ</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+7 (___) ___-__-__"
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </label>

            <label className="block">
              <span className="block text-sm font-medium text-slate-700 mb-1.5">
                РџСЂРµРґРїРѕС‡С‚РёС‚РµР»СЊРЅС‹Р№ РєР°РЅР°Р» СѓРІРµРґРѕРјР»РµРЅРёР№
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
              <span>РџСЂРѕС„РёР»СЊ СЃРѕС…СЂР°РЅС‘РЅ</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || (!fullName.trim() && !phone.trim())}
            className={`${PRIMARY_BTN} w-full mt-5 inline-flex items-center justify-center gap-2`}
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            РЎРѕС…СЂР°РЅРёС‚СЊ РЅР°СЃС‚СЂРѕР№РєРё
          </button>
        </div>


        {/* Install-to-homescreen card: hidden entirely inside a standalone PWA. */}
        {!standalone && (
          <div className={`${CARD} p-5 sm:p-7`}>
            <div className="flex items-center gap-2 mb-1">
              <Smartphone className="w-5 h-5 text-[#1D4ED8]" />
              <h3 className={`text-lg ${HEADING}`}>РЈСЃС‚Р°РЅРѕРІРёС‚СЊ РїСЂРёР»РѕР¶РµРЅРёРµ Рё СЃРѕР·РґР°С‚СЊ СЏСЂР»С‹Рє</h3>
            </div>
            <p className="text-slate-500 text-sm mb-4">
              Р”РѕР±Р°РІСЊС‚Рµ РєР°Р±РёРЅРµС‚ РЅР° РіР»Р°РІРЅС‹Р№ СЌРєСЂР°РЅ вЂ” РєР°Рє РѕР±С‹С‡РЅРѕРµ РїСЂРёР»РѕР¶РµРЅРёРµ.
            </p>

            <ul className="space-y-2.5 mb-5">
              <li className="flex items-start gap-2 text-sm text-slate-700">
                <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                РњРіРЅРѕРІРµРЅРЅС‹Рµ СЃС‚Р°С‚СѓСЃС‹ РїРѕ РґРµР»Сѓ
              </li>
              <li className="flex items-start gap-2 text-sm text-slate-700">
                <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                Р‘С‹СЃС‚СЂС‹Р№ С‡Р°С‚ СЃ СЋСЂРёСЃС‚РѕРј
              </li>
              <li className="flex items-start gap-2 text-sm text-slate-700">
                <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                Р”РѕСЃС‚СѓРї Рє РґРѕРєСѓРјРµРЅС‚Р°Рј РІ 1 РєР°СЃР°РЅРёРµ
              </li>
            </ul>

            {canInstallApp ? (
              <button
                type="button"
                onClick={onInstallApp}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold px-6 py-3 transition-colors"
              >
                <Download className="w-5 h-5" />
                РЈСЃС‚Р°РЅРѕРІРёС‚СЊ РїСЂРёР»РѕР¶РµРЅРёРµ
              </button>
            ) : (
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                <p className="text-xs text-slate-600 leading-relaxed flex items-start gap-2">
                  <Download className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>
                    РќР° iPhone РІ Safari РЅР°Р¶РјРёС‚Рµ В«РџРѕРґРµР»РёС‚СЊСЃСЏВ» в†’ В«РќР° СЌРєСЂР°РЅ Р”РѕРјРѕР№В». Р’ Chrome РЅР°
                    Android вЂ” РјРµРЅСЋ В«в‹®В» в†’ В«РЈСЃС‚Р°РЅРѕРІРёС‚СЊ РїСЂРёР»РѕР¶РµРЅРёРµВ».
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
              <h3 className={`text-lg ${HEADING}`}>Р РµС„РµСЂР°Р»СЊРЅР°СЏ РїСЂРѕРіСЂР°РјРјР° Рё РІРёРґРµРѕРѕС‚Р·С‹РІ</h3>
            </div>
            <p className="text-slate-500 text-sm leading-relaxed">
              РћС‚РєСЂРѕРµС‚СЃСЏ РїРѕСЃР»Рµ СѓСЃРїРµС€РЅРѕРіРѕ РІРѕР·РІСЂР°С‚Р° СЃСЂРµРґСЃС‚РІ РїРѕ РІР°С€РµРјСѓ РєСЂРµРґРёС‚Сѓ: РґРµР»РёС‚РµСЃСЊ
              СЂРµС„РµСЂР°Р»СЊРЅРѕР№ СЃСЃС‹Р»РєРѕР№ СЃ РґСЂСѓР·СЊСЏРјРё Рё РїРѕР»СѓС‡Р°Р№С‚Рµ Р±РѕРЅСѓСЃ Р·Р° РІРёРґРµРѕРѕС‚Р·С‹РІ.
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
        <h3 className={`text-lg ${HEADING}`}>Р РµС„РµСЂР°Р»СЊРЅР°СЏ РїСЂРѕРіСЂР°РјРјР° Рё РІРёРґРµРѕРѕС‚Р·С‹РІ</h3>
      </div>
      <p className="text-slate-500 text-sm mb-4">
        РЎРїР°СЃРёР±Рѕ, С‡С‚Рѕ Р±С‹Р»Рё СЃ РЅР°РјРё! Р”РµР»РёС‚РµСЃСЊ СЃСЃС‹Р»РєРѕР№ Рё РїРѕР»СѓС‡Р°Р№С‚Рµ Р±РѕРЅСѓСЃС‹.
      </p>

      <div className={`${EMERALD_PANEL} rounded-xl p-4 mb-4`}>
        <p className="text-xs font-medium text-emerald-800/80 mb-1">
          РџСЂРёРіР»Р°С€РµРЅРѕ РґСЂСѓР·РµР№
        </p>
        <p className="text-2xl font-extrabold">0 РґСЂСѓР·РµР№ В· 0 в‚Ѕ РЅР°С‡РёСЃР»РµРЅРѕ</p>
      </div>

      <label className="block mb-4">
        <span className="block text-sm font-medium text-slate-700 mb-1.5">
          Р’Р°С€Р° РїРµСЂСЃРѕРЅР°Р»СЊРЅР°СЏ СЃСЃС‹Р»РєР°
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
            {copied ? "РЎРєРѕРїРёСЂРѕРІР°РЅРѕ" : "РљРѕРїРёСЂРѕРІР°С‚СЊ"}
          </button>
        </div>
      </label>

      <button type="button" className={`${PRIMARY_BTN} w-full inline-flex items-center justify-center gap-2`}>
        <Video className="w-5 h-5" />
        Р—Р°РїРёСЃР°С‚СЊ РІРёРґРµРѕРѕС‚Р·С‹РІ РїРѕ С€Р°Р±Р»РѕРЅСѓ (РѕС‚РІРµС‚С‹ РЅР° 3 РІРѕРїСЂРѕСЃР°) Рё РїРѕР»СѓС‡РёС‚СЊ Р±РѕРЅСѓСЃ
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
        <h3 className={`text-lg ${HEADING}`}>РЈРІРµРґРѕРјР»РµРЅРёСЏ</h3>
      </div>
      <p className="text-slate-500 text-sm mb-4">
        РЎР»РµРґРёС‚Рµ Р·Р° РґРµР»РѕРј РїСЂСЏРјРѕ СЃ СЌРєСЂР°РЅР° С‚РµР»РµС„РѕРЅР°.
      </p>

      {notificationsEnabled ? (
        <div className={`${EMERALD_PANEL} rounded-xl px-4 py-3 text-sm font-medium flex items-start gap-2`}>
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <span>РЈРІРµРґРѕРјР»РµРЅРёСЏ РІРєР»СЋС‡РµРЅС‹ вЂў РџСЂРѕРґСѓР±Р»РёСЂСѓРµРј РЅР° Email</span>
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
            Р’РєР»СЋС‡РёС‚СЊ Push-СѓРІРµРґРѕРјР»РµРЅРёСЏ
          </button>
          {notificationsBlocked && (
            <p className="text-xs text-slate-500 leading-relaxed mt-3">
              РЈРІРµРґРѕРјР»РµРЅРёСЏ Р·Р°Р±Р»РѕРєРёСЂРѕРІР°РЅС‹ РІ РЅР°СЃС‚СЂРѕР№РєР°С… Р±СЂР°СѓР·РµСЂР°. Р Р°Р·СЂРµС€РёС‚Рµ РёС… РґР»СЏ Vernicredit вЂ”
              Рё РјС‹ РїСЂРѕРґСѓР±Р»РёСЂСѓРµРј РєР°Р¶РґРѕРµ РѕР±РЅРѕРІР»РµРЅРёРµ РЅР° Email.
            </p>
          )}
        </>
      )}
    </div>
  );
}

// Terms / zero-prepayment card reused across tabs.
function TermsCard() {
  return (
    <div className={`${CARD} p-5 sm:p-6`}>
      <h3 className={`text-lg ${HEADING} mb-3`}>РЈСЃР»РѕРІРёСЏ СЂР°Р±РѕС‚С‹</h3>
      <div className={`${EMERALD_PANEL} rounded-xl p-4 mb-4`}>
        <p className="text-2xl font-extrabold">0 в‚Ѕ</p>
        <p className="text-sm mt-0.5">РїСЂРµРґРѕРїР»Р°С‚С‹ Р·Р° СЂР°Р±РѕС‚Сѓ РїРѕ РІР°С€РµРјСѓ РґРµР»Сѓ</p>
      </div>
      <p className="text-sm text-slate-600 leading-relaxed">
        РљРѕРјРёСЃСЃРёСЋ РІС‹ РѕРїР»Р°С‡РёРІР°РµС‚Рµ С‚РѕР»СЊРєРѕ РїРѕСЃР»Рµ С‚РѕРіРѕ, РєР°Рє Р±Р°РЅРє Р·Р°С‡РёСЃР»РёС‚ СЃСЂРµРґСЃС‚РІР° РЅР° РІР°С€Сѓ РєР°СЂС‚Сѓ.
        РќРёРєР°РєРёС… РїР»Р°С‚РµР¶РµР№ РІРїРµСЂС‘Рґ.
      </p>
    </div>
  );
}

// ---- Deferred PWA install popup (12s delay, once per user) ----

function InstallPopup({
  canInstallApp,
  onInstallApp,
}: {
  canInstallApp: boolean;
  onInstallApp: () => Promise<void>;
}) {
  const [visible, setVisible] = useState<boolean>(false);
  const [ios, setIos] = useState<boolean>(false);

  useEffect(() => {
    if (isStandalonePwa()) return; // Never nag inside an installed PWA.
    if (typeof window === "undefined") return;
    if (window.localStorage.getItem(PWA_POPUP_KEY) === "1") return;

    setIos(isIosSafari());
    const timer = window.setTimeout(() => setVisible(true), 12000);
    return () => window.clearTimeout(timer);
  }, []);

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
          aria-label="Р—Р°РєСЂС‹С‚СЊ"
          className="absolute top-3 right-3 text-slate-400 hover:text-slate-600"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 mb-2">
          <Smartphone className="w-5 h-5 text-[#1D4ED8]" />
          <p className={`text-base ${HEADING}`}>РЈСЃС‚Р°РЅРѕРІРёС‚Рµ РєР°Р±РёРЅРµС‚ РЅР° С‚РµР»РµС„РѕРЅ</p>
        </div>
        <p className="text-sm text-slate-500 leading-relaxed mb-4">
          РњРіРЅРѕРІРµРЅРЅС‹Рµ СЃС‚Р°С‚СѓСЃС‹ РїРѕ РґРµР»Сѓ, Р±С‹СЃС‚СЂС‹Р№ С‡Р°С‚ СЃ СЋСЂРёСЃС‚РѕРј Рё РґРѕРєСѓРјРµРЅС‚С‹ РІ 1 РєР°СЃР°РЅРёРµ.
        </p>

        {canInstallApp ? (
          <button
            type="button"
            onClick={() => {
              onInstallApp();
              dismiss();
            }}
            className={`${PRIMARY_BTN} w-full inline-flex items-center justify-center gap-2`}
          >
            <Download className="w-4 h-4" />
            РЈСЃС‚Р°РЅРѕРІРёС‚СЊ
          </button>
        ) : (
          <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2.5 leading-relaxed">
            {ios
              ? "РќР°Р¶РјРёС‚Рµ В«РџРѕРґРµР»РёС‚СЊСЃСЏВ» в†’ В«РќР° СЌРєСЂР°РЅ Р”РѕРјРѕР№В», С‡С‚РѕР±С‹ РґРѕР±Р°РІРёС‚СЊ СЏСЂР»С‹Рє."
              : "РћС‚РєСЂРѕР№С‚Рµ РјРµРЅСЋ Р±СЂР°СѓР·РµСЂР° Рё РІС‹Р±РµСЂРёС‚Рµ В«РЈСЃС‚Р°РЅРѕРІРёС‚СЊ РїСЂРёР»РѕР¶РµРЅРёРµВ»."}
          </p>
        )}
      </div>
    </div>
  );
}

