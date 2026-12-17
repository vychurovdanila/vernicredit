"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  LogOut,
  Loader2,
  MessageCircle,
  Briefcase,
  User as UserIcon,
} from "lucide-react";
import {
  createApplication,
  getMe,
  getMyApplications,
  uploadApplicationDocument,
  submitApplicationForReview,
  clearToken,
  getToken,
  type Application,
  type ApplicationDocument,
  type CreditType,
  type User,
} from "@/src/api/client";
import {
  EMERALD_PANEL,
  HEADING,
  asErrorMessage,
  extractErrorMessage,
  type BeforeInstallPromptEvent,
  type CabinetTab,
} from "components/lk/types";
import { AuthPanel } from "components/lk/AuthPanel";
import { WelcomeOnboarding, InstallPopup } from "components/lk/WelcomeWizardModal";
import { ManagerChatTab } from "components/lk/ManagerChatTab";
import { CreateApplicationCard, CaseDocumentsTab } from "components/lk/CasesTab";
import { ProfileSettingsTab } from "components/lk/ProfileTab";

// ---- Main entry: cabinet shell with auth-aware header ----

export default function PersonalCabinetPage() {
  // Tracks whether a user session is active so the header can gate the
  // logout button.
  const [authed, setAuthed] = useState<boolean>(false);
  // Loaded profile, lifted up so the header can show the name / shortcut.
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  // Incremented on every "Ваше имя" click to re-trigger the profile focus.
  const [nameFocusRequest, setNameFocusRequest] = useState<number>(0);
  // True while the window is scrolled down past the threshold: the top bar
  // slides out of view and the chat header re-anchors to the very top.
  const [headerHidden, setHeaderHidden] = useState<boolean>(false);

  const openNameEditor = useCallback(() => {
    setNameFocusRequest((n) => n + 1);
  }, []);

  // Track the window scroll offset and hide the header once the user scrolls
  // down more than 40px; scrolling back up reveals it again.
  useEffect(() => {
    const handleScroll = () => {
      setHeaderHidden(window.scrollY > 40);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // useSearchParams must live inside a Suspense boundary for a clean build.
  return (
    <div className="bg-[#F4F7FB] min-h-screen flex flex-col">
      <CabinetHeader
        authenticated={authed}
        user={currentUser}
        onNameClick={openNameEditor}
        hidden={headerHidden}
      />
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
        <CabinetContent
          onAuthChange={setAuthed}
          onUserChange={setCurrentUser}
          nameFocusRequest={nameFocusRequest}
          headerHidden={headerHidden}
        />
      </Suspense>
    </div>
  );
}

function CabinetHeader({
  authenticated,
  user,
  onNameClick,
  hidden,
}: {
  authenticated: boolean;
  user: User | null;
  onNameClick: () => void;
  // When true the bar slides out of view while scrolling down.
  hidden: boolean;
}) {
  const router = useRouter();
  // Trimmed display name; an empty string means "name not set yet".
  const displayName =
    user && typeof user.full_name === "string" ? user.full_name.trim() : "";
  return (
    <header
      className={`bg-white/90 backdrop-blur border-b border-slate-200/80 sticky top-0 z-20 transition-transform duration-300 ${
        hidden ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo only — no link back to "/", to avoid a redirect loop */}
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-[#1D4ED8]" />
          <span className={`text-lg ${HEADING}`}>Vernicredit</span>
        </div>
        <div className="flex items-center gap-2">
          {authenticated && (
            <>
              {displayName ? (
                <span className="text-xs sm:text-sm font-semibold text-slate-700 max-w-[9rem] sm:max-w-none truncate">
                  {displayName}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onNameClick}
                  className="text-xs sm:text-sm font-semibold text-[#1D4ED8] hover:underline"
                >
                  Ваше имя
                </button>
              )}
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
            </>
          )}
        </div>
      </div>
    </header>
  );
}

// ---- Main content: orchestrates auth gating and the dashboard ----

function CabinetContent({
  onAuthChange,
  onUserChange,
  nameFocusRequest,
  headerHidden,
}: {
  onAuthChange: (authed: boolean) => void;
  onUserChange: (user: User | null) => void;
  nameFocusRequest: number;
  // Mirrors the top bar visibility so the chat header can re-anchor itself.
  headerHidden: boolean;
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

  // Mirror the profile upward so the header can render the name / shortcut.
  useEffect(() => {
    onUserChange(user);
  }, [user, onUserChange]);

  // Open the Step 3 onboarding overlay once a freshly registered user lands in
  // the cabinet with the ?welcome=1 flag set.
  useEffect(() => {
    if (!mounted) return;
    if (queryWelcome && user) {
      setShowWelcome(true);
    }
  }, [mounted, queryWelcome, user]);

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
  // This hook must stay above every conditional `return` so the hook order is
  // identical on each render (React error #310 otherwise).
  useEffect(() => {
    if (!booting && user && applications.length === 0) {
      setMode("create");
    }
  }, [booting, user, applications.length]);

  // Initial tab handed to the dashboard. Bumped together with `profileFocusNonce`
  // so repeated "Ваше имя" clicks re-open the profile tab with focus.
  const [initialTab, setInitialTab] = useState<CabinetTab>("chat");
  const [profileFocusNonce, setProfileFocusNonce] = useState<number>(0);

  // Header shortcut target: open the profile tab and focus the ФИО field.
  useEffect(() => {
    if (nameFocusRequest <= 0) return;
    setMode("dashboard");
    setInitialTab("profile");
    setProfileFocusNonce(nameFocusRequest);
  }, [nameFocusRequest]);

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
    <main className="flex-1 max-w-6xl w-full mx-auto px-0 py-0 sm:px-6 sm:py-6">
      {typeof error === "string" && error && (
        <div className={`${EMERALD_PANEL} mx-4 sm:mx-0 mb-5 rounded-xl px-4 py-3 text-sm`}>
          {error}
        </div>
      )}

      {mode === "create" ? (
        <div className="px-4 sm:px-0">
          <CreateApplicationCard
            onCreated={handleCreated}
            onError={(message) => setError(asErrorMessage(message))}
          />
        </div>
      ) : (
        <Dashboard
          user={user}
          applications={applications}
          initialTab={initialTab}
          profileFocusNonce={profileFocusNonce}
          headerHidden={headerHidden}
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

function Dashboard({
  user,
  applications,
  initialTab,
  profileFocusNonce,
  headerHidden,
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
  // Starting tab, updated by the parent when the header shortcut is used.
  initialTab: CabinetTab;
  // Bumped by the header shortcut to re-focus the profile name field.
  profileFocusNonce: number;
  // Forwarded to the chat so its sticky header never hides under the top bar.
  headerHidden: boolean;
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

  const [tab, setTab] = useState<CabinetTab>(initialTab);

  // Follow the tab requested by the header "Ваше имя" shortcut.
  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, profileFocusNonce]);

  // Default tab is the chat; other tabs are reachable without applications.
  // `strokeWidth={1.75}` keeps the tab icons minimalist and consistent.
  const tabs: { id: CabinetTab; label: string; short: string; Icon: typeof MessageCircle }[] = [
    { id: "chat", label: "Чат", short: "Чат", Icon: MessageCircle },
    { id: "case", label: "Дела", short: "Дела", Icon: Briefcase },
    { id: "profile", label: "Профиль", short: "Профиль", Icon: UserIcon },
  ];

  return (
    <div
      className={
        tab === "chat"
          ? "lg:pb-0"
          : "pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0"
      }
    >
      {/* Desktop tab bar */}
      <div className="hidden lg:flex items-center gap-1.5 mb-6 mt-6 bg-white rounded-2xl border border-slate-200/80 p-1.5 shadow-[0_12px_36px_rgba(15,23,42,0.05)]">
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
          headerHidden={headerHidden}
          onProfileUpdate={onProfileUpdate}
          onUpload={onUpload}
          onActionComplete={onActionComplete}
        />
      )}

      {tab === "case" && (
        <div className="px-4 sm:px-0">
          <CaseDocumentsTab
            applications={safeApps}
            onUpload={onUpload}
            onSubmit={onSubmit}
            onError={onError}
            onActionComplete={onActionComplete}
            onNewApplication={onNewApplication}
            onOpenProfile={() => setTab("profile")}
          />
        </div>
      )}

      {tab === "profile" && (
        <div className="px-4 sm:px-0">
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
            autoFocusName={profileFocusNonce > 0}
          />
        </div>
      )}

      {/* Mobile bottom tab bar (respects the iOS home-indicator safe area). */}
      <nav
        className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 grid grid-cols-3 lg:hidden pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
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

      {/* Solid white underlay pinned to the very bottom of the viewport so the
          coloured page background never bleeds through below the mobile tab bar
          (fixes the bottom strip on Samsung devices). */}
      <div className="fixed bottom-0 inset-x-0 h-6 bg-white z-30 pointer-events-none lg:hidden" />
    </div>
  );
}
