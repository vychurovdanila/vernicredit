"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  LogOut,
  Loader2,
  FileText,
  AlertTriangle,
  Check,
  Download,
  RefreshCw,
  Gavel,
  Briefcase,
  Wallet,
  Inbox,
  MessageSquare,
  Users,
  LineChart,
  Search,
  Percent,
  Coins,
  Landmark,
  ScrollText,
} from "lucide-react";
import {
  loginUser,
  getMe,
  getAdminApplications,
  updateAdminApplication,
  downloadAdminDocument,
  getAdminClients,
  clearToken,
  getToken,
  getApiErrorMessage,
  type AdminApplication,
  type AdminApplicationUpdate,
  type AdminClientItem,
  type CreditType,
} from "@/src/api/client";
import { AdminChatPanel } from "@/components/admin/AdminChatPanel";

// ---- Shared design tokens (mirror the marketing home page) ----
const CARD =
  "bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-[0_12px_36px_rgba(15,23,42,0.05)]";
const HEADING = "text-[rgb(6,25,69)] font-extrabold";
const PRIMARY_BTN =
  "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold rounded-xl px-6 py-3 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed";
const EMERALD_PANEL = "bg-emerald-50/85 border border-emerald-200 text-emerald-950";
const INPUT =
  "w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20";

// Top-level CRM tabs: cases & chat, clients directory and finance summary.
type CrmTab = "cases" | "clients" | "finance";

const CRM_TABS: { id: CrmTab; label: string; icon: React.ReactNode }[] = [
  { id: "cases", label: "Заявки и чаты", icon: <MessageSquare className="w-4 h-4" /> },
  { id: "clients", label: "Клиенты", icon: <Users className="w-4 h-4" /> },
  { id: "finance", label: "Финансы", icon: <LineChart className="w-4 h-4" /> },
];

const CREDIT_TYPE_LABELS: Record<CreditType, string> = {
  auto: "Автокредит",
  consumer: "Потребительский кредит",
  card: "Кредитная карта",
};

// Statuses used by the CRM filter tabs and the status select.
const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "new", label: "Новая" },
  { value: "audit", label: "На аудите" },
  { value: "strategy", label: "Стратегия" },
  { value: "sent", label: "Отправлено" },
  { value: "approved", label: "Одобрено" },
  { value: "paid", label: "Выплачено" },
  { value: "rejected", label: "Отклонено" },
];

// Status filter chips displayed above the application list.
const FILTER_TABS: { value: string; label: string }[] = [
  { value: "all", label: "Все" },
  { value: "new", label: "Новые" },
  { value: "audit", label: "На аудите" },
  { value: "strategy", label: "Стратегия" },
  { value: "sent", label: "Отправлено" },
  { value: "paid", label: "Выплачено" },
];

function statusLabel(status: string): string {
  const found = STATUS_OPTIONS.find((item) => item.value === status);
  return found?.label ?? status;
}

function statusBadgeClass(status: string): string {
  if (status === "paid" || status === "approved") {
    return "bg-emerald-50/85 border border-emerald-200 text-emerald-950";
  }
  if (status === "rejected") {
    return "bg-rose-50 border border-rose-200 text-rose-800";
  }
  if (status === "audit" || status === "strategy") {
    return "bg-amber-50 border border-amber-200 text-amber-900";
  }
  return "bg-blue-50 border border-blue-200 text-[rgb(6,25,69)]";
}

function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return new Intl.NumberFormat("ru-RU").format(Math.round(value));
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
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

function extractErrorMessage(err: unknown, fallback: string): string {
  return getApiErrorMessage(err, fallback);
}


// ---- Page shell ----

export default function AdminPage() {
  // Tracks whether a valid session with admin rights is active.
  const [authorized, setAuthorized] = useState<boolean>(false);

  return (
    <div className="bg-[#F4F7FB] min-h-screen flex flex-col">
      <AdminHeader authorized={authorized} />
      <AdminContent onAuthChange={setAuthorized} />
      <AdminFooter />
    </div>
  );
}

function AdminHeader({ authorized }: { authorized: boolean }) {
  const router = useRouter();
  return (
    <header className="bg-white/90 backdrop-blur border-b border-slate-200/80 sticky top-0 z-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo only — "/" and "/lk" both redirect back to /admin for staff */}
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-[#1D4ED8]" />
          <span className={`text-lg ${HEADING}`}>Vernicredit • CRM</span>
        </div>
        <div className="flex items-center gap-2">
          {authorized && (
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

function AdminFooter() {
  return (
    <footer className="bg-[rgb(5,20,55)] text-slate-300 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 text-center text-sm">
        <p className="flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Внутренняя CRM менеджера · доступ только для администраторов
        </p>
        <p className="mt-2 text-slate-400 text-xs">
          © {new Date().getFullYear()} Vernicredit. Данные защищены по 152-ФЗ.
        </p>
      </div>
    </footer>
  );
}

// ---- Main content: orchestrates admin auth gating and the CRM ----

function AdminContent({
  onAuthChange,
}: {
  onAuthChange: (authorized: boolean) => void;
}) {
  const [booting, setBooting] = useState<boolean>(true);
  const [authorized, setAuthorized] = useState<boolean>(false);
  // "login" -> no token / 401; "forbidden" -> the account lacks admin rights.
  const [gate, setGate] = useState<"login" | "forbidden">("login");
  const [applications, setApplications] = useState<AdminApplication[]>([]);

  const loadApplications = useCallback(async () => {
    const list = await getAdminApplications();
    setApplications(list);
    return list;
  }, []);

  const bootstrap = useCallback(async () => {
    setBooting(true);
    try {
      if (!getToken()) {
        setAuthorized(false);
        setGate("login");
        onAuthChange(false);
        return;
      }
      // Probe the session; a 403 here means the account lacks admin rights.
      await getMe();
      await loadApplications();
      setAuthorized(true);
      onAuthChange(true);
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      setAuthorized(false);
      onAuthChange(false);
      setGate(status === 403 ? "forbidden" : "login");
    } finally {
      setBooting(false);
    }
  }, [loadApplications, onAuthChange]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const handleLogin = useCallback(async () => {
    await loadApplications();
    setAuthorized(true);
    onAuthChange(true);
  }, [loadApplications, onAuthChange]);

  if (booting) {
    return (
      <div className="flex-1 flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8]" />
      </div>
    );
  }

  if (!authorized) {
    return (
      <main className="flex-1 max-w-md w-full mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <AdminLoginCard mode={gate} onSuccess={handleLogin} />
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <CrmDashboard applications={applications} onRefresh={loadApplications} />
    </main>
  );
}

// ---- CRM login / access card ----

function AdminLoginCard({
  mode,
  onSuccess,
}: {
  mode: "login" | "forbidden";
  onSuccess: () => Promise<void>;
}) {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const canSubmit = email.trim().length > 0 && password.length > 0;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!canSubmit) return;
    setLoading(true);
    try {
      await loginUser({ email: email.trim(), password });
      await onSuccess();
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 403) {
        setError(
          "У вашего аккаунта нет прав администратора. Назначьте роль через scripts/make_admin.py",
        );
      } else {
        setError(
          extractErrorMessage(
            err,
            "Не удалось войти. Проверьте email и пароль и попробуйте снова.",
          ),
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`${CARD} p-6 sm:p-8`}>
      <div className="flex items-center gap-3 mb-5">
        <span className="bg-blue-50 w-11 h-11 rounded-xl flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5 text-[#1D4ED8]" />
        </span>
        <div>
          <h1 className={`text-xl ${HEADING}`}>Вход в CRM</h1>
          <p className="text-sm text-slate-500">
            Доступ только для менеджеров с правами администратора
          </p>
        </div>
      </div>

      {mode === "forbidden" && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-3 text-sm mb-5">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            У вашего аккаунта нет прав администратора. Назначьте роль через
            scripts/make_admin.py
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@example.com"
            autoComplete="email"
            className={INPUT}
          />
        </label>

        <label className="block">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Пароль</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Пароль администратора"
            autoComplete="current-password"
            className={INPUT}
          />
        </label>

        {error && (
          <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" disabled={!canSubmit || loading} className={`${PRIMARY_BTN} w-full`}>
          {loading ? (
            <span className="inline-flex items-center gap-2 justify-center">
              <Loader2 className="w-4 h-4 animate-spin" />
              Входим…
            </span>
          ) : (
            "Войти в CRM"
          )}
        </button>
      </form>
    </div>
  );
}


// ---- CRM dashboard: three top-level tabs ----

function CrmDashboard({
  applications,
  onRefresh,
}: {
  applications: AdminApplication[];
  onRefresh: () => Promise<AdminApplication[]>;
}) {
  // "cases" is the default tab.
  const [activeTab, setActiveTab] = useState<CrmTab>("cases");
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl sm:text-3xl ${HEADING}`}>CRM Vernicredit</h1>
          <p className="text-slate-500 mt-1 text-sm">
            Заявки, клиенты, переписка и финансы в одном рабочем месте менеджера
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] border border-slate-200 rounded-xl px-4 py-2 hover:bg-blue-50 transition-colors disabled:opacity-50"
        >
          {refreshing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          Обновить
        </button>
      </div>

      {/* Top-level tab switcher */}
      <div className="flex flex-wrap gap-2">
        {CRM_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`inline-flex items-center gap-2 text-sm font-semibold rounded-xl px-4 py-2.5 border transition-colors ${
              activeTab === item.id
                ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {activeTab === "cases" && (
        <CasesTab applications={applications} onRefresh={onRefresh} />
      )}
      {activeTab === "clients" && <ClientsTab />}
      {activeTab === "finance" && <FinanceTab applications={applications} />}
    </div>
  );
}

// A compact KPI card reused across the finance and cases tabs.
function KpiCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className={`${CARD} p-5`}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        {icon}
      </div>
      <p className={`text-2xl font-extrabold mt-2 ${HEADING}`}>{value}</p>
    </div>
  );
}

// A single emerald KPI panel for money figures.
function MoneyKpi({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className={`${EMERALD_PANEL} rounded-2xl sm:rounded-3xl border p-5`}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium opacity-90">{label}</span>
        {icon}
      </div>
      <p className="text-2xl font-extrabold mt-2">{value} ₽</p>
    </div>
  );
}


// ---- Tab 1: Cases & Chat ----

// Right-side view mode for the selected case.
type CaseView = "chat" | "docs";

function CasesTab({
  applications,
  onRefresh,
}: {
  applications: AdminApplication[];
  onRefresh: () => Promise<AdminApplication[]>;
}) {
  const [tab, setTab] = useState<string>("all");
  const [query, setQuery] = useState<string>("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [view, setView] = useState<CaseView>("chat");

  const filtered = useMemo(() => {
    const byStatus =
      tab === "all" ? applications : applications.filter((a) => a.status === tab);
    const q = query.trim().toLowerCase();
    if (!q) return byStatus;
    return byStatus.filter((a) => {
      const haystack = [a.user_name, a.user_email, a.bank]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [applications, tab, query]);

  // Keep a valid selection whenever the filtered list changes.
  useEffect(() => {
    if (filtered.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!filtered.some((a) => a.id === selectedId)) {
      setSelectedId(filtered[0].id);
    }
  }, [filtered, selectedId]);

  const selected = useMemo(
    () => applications.find((a) => a.id === selectedId) ?? null,
    [applications, selectedId],
  );

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Left column: search, status filters and the application list */}
      <div className="lg:col-span-5 space-y-4">
        <div className={`${CARD} p-4 space-y-3`}>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по клиенту, email или банку"
              className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {FILTER_TABS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setTab(item.value)}
                className={`text-xs font-semibold rounded-full px-3 py-1.5 border transition-colors ${
                  tab === item.value
                    ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <ApplicationList
          applications={filtered}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
      </div>

      {/* Right column: selected case with chat/docs toggle */}
      <div className="lg:col-span-7">
        {selected ? (
          <div className="space-y-6">
            <CaseHeader application={selected} />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setView("chat")}
                className={`inline-flex items-center gap-2 text-sm font-semibold rounded-xl px-4 py-2.5 border transition-colors ${
                  view === "chat"
                    ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                Чат с клиентом
              </button>
              <button
                type="button"
                onClick={() => setView("docs")}
                className={`inline-flex items-center gap-2 text-sm font-semibold rounded-xl px-4 py-2.5 border transition-colors ${
                  view === "docs"
                    ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <ScrollText className="w-4 h-4" />
                Документы и статус
              </button>
            </div>

            {view === "chat" ? (
              <AdminChatPanel applicationId={selected.id} />
            ) : (
              <div className="space-y-6">
                <DocumentsBlock application={selected} />
                <UpdateForm application={selected} onSaved={onRefresh} />
              </div>
            )}
          </div>
        ) : (
          <div className={`${CARD} p-8 text-center`}>
            <span className="mx-auto bg-blue-50 w-12 h-12 rounded-xl flex items-center justify-center mb-3">
              <FileText className="w-5 h-5 text-[#1D4ED8]" />
            </span>
            <p className={`${HEADING}`}>Выберите заявку</p>
            <p className="text-sm text-slate-500 mt-1">
              Нажмите на заявку слева, чтобы открыть чат и документы.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}


// Compact summary header shown above the chat / docs toggle.
function CaseHeader({ application }: { application: AdminApplication }) {
  return (
    <div className={`${CARD} p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className={`text-lg ${HEADING} truncate`}>
            {application.user_name || "Без имени"}
          </h2>
          <p className="text-sm text-slate-500 truncate">
            {application.user_email || "—"} · {application.bank} ·{" "}
            {CREDIT_TYPE_LABELS[application.credit_type] ?? application.credit_type}
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full text-xs font-semibold px-2.5 py-1 ${statusBadgeClass(
            application.status,
          )}`}
        >
          {statusLabel(application.status)}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3 mt-4">
        <div>
          <p className="text-xs text-slate-400">Сумма кредита</p>
          <p className="text-sm font-semibold text-[rgb(6,25,69)]">
            {formatMoney(application.loan_amount)} ₽
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Возврат</p>
          <p className="text-sm font-semibold text-[rgb(6,25,69)]">
            {formatMoney(application.total_returned)} ₽
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Комиссия</p>
          <p className="text-sm font-semibold text-[rgb(6,25,69)]">
            {formatMoney(application.total_commission)} ₽
          </p>
        </div>
      </div>
    </div>
  );
}

// ---- Left column: list of application cards ----

function ApplicationList({
  applications,
  selectedId,
  onSelect,
}: {
  applications: AdminApplication[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  if (applications.length === 0) {
    return (
      <div className={`${CARD} p-8 text-center`}>
        <span className="mx-auto bg-blue-50 w-12 h-12 rounded-xl flex items-center justify-center mb-3">
          <Inbox className="w-5 h-5 text-[#1D4ED8]" />
        </span>
        <p className={`${HEADING}`}>Заявок по этому фильтру нет</p>
        <p className="text-sm text-slate-500 mt-1">
          Выберите другой статус или обновите список.
        </p>
      </div>
    );
  }

  return (
    <div className={`${CARD} overflow-hidden`}>
      <ul className="divide-y divide-slate-100">
        {applications.map((app) => {
          const isActive = app.id === selectedId;
          return (
            <li key={app.id}>
              <button
                type="button"
                onClick={() => onSelect(app.id)}
                className={`w-full text-left px-5 py-4 transition-colors ${
                  isActive ? "bg-blue-50/70" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[rgb(6,25,69)] truncate">
                      {app.user_name || "Без имени"}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {app.user_email || "—"}
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {app.bank} · {CREDIT_TYPE_LABELS[app.credit_type] ?? app.credit_type}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-flex items-center rounded-full text-xs font-semibold px-2.5 py-1 ${statusBadgeClass(
                        app.status,
                      )}`}
                    >
                      {statusLabel(app.status)}
                    </span>
                    <p className="text-xs text-slate-400 mt-1.5">
                      <FileText className="w-3.5 h-3.5 inline" /> {app.documents?.length ?? 0} док.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                  <span>Сумма: {formatMoney(app.loan_amount)} ₽</span>
                  <span>
                    Вилка: {formatMoney(app.pre_return_min)}–{formatMoney(app.pre_return_max)} ₽
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}


// ---- Documents block: client uploads, each downloadable by the manager ----

function DocumentsBlock({ application }: { application: AdminApplication }) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string>("");

  const handleDownload = async (documentId: number, docType: string) => {
    setError("");
    setBusyId(documentId);
    try {
      await downloadAdminDocument(documentId, `${docType}-${documentId}.pdf`);
    } catch (err: unknown) {
      setError(
        extractErrorMessage(err, "Не удалось скачать файл. Попробуйте позже."),
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className={`${CARD} p-5 sm:p-6`}>
      <h2 className={`text-lg ${HEADING} mb-1`}>Документы клиента</h2>
      <p className="text-sm text-slate-500 mb-4">
        Заявка №{application.id} · {application.user_name || "Без имени"}
      </p>

      {error && (
        <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm mb-4">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {application.documents && application.documents.length > 0 ? (
        <ul className="space-y-2">
          {application.documents.map((doc) => (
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
                <p className="text-xs text-slate-500">
                  Загружен {formatDate(doc.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDownload(doc.id, doc.doc_type)}
                disabled={busyId === doc.id}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] border border-slate-200 rounded-lg px-3 py-2 hover:bg-blue-50 transition-colors disabled:opacity-50 shrink-0"
              >
                {busyId === doc.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                Скачать файл
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-500 rounded-xl border border-dashed border-slate-200 px-4 py-5 text-center">
          Клиент ещё не загрузил документы.
        </p>
      )}
    </div>
  );
}


// ---- Manager form: status, payout figures and a status-history comment ----

function UpdateForm({
  application,
  onSaved,
}: {
  application: AdminApplication;
  onSaved: () => Promise<AdminApplication[]>;
}) {
  const [status, setStatus] = useState<string>(application.status);
  const [totalReturned, setTotalReturned] = useState<string>(
    application.total_returned !== null && application.total_returned !== undefined
      ? String(application.total_returned)
      : "",
  );
  const [finalPercent, setFinalPercent] = useState<string>(
    application.final_percent !== null && application.final_percent !== undefined
      ? String(application.final_percent)
      : "35",
  );
  const [comment, setComment] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

  // Reset the editable fields whenever a different application is selected.
  useEffect(() => {
    setStatus(application.status);
    setTotalReturned(
      application.total_returned !== null && application.total_returned !== undefined
        ? String(application.total_returned)
        : "",
    );
    setFinalPercent(
      application.final_percent !== null && application.final_percent !== undefined
        ? String(application.final_percent)
        : "35",
    );
    setComment("");
    setError("");
    setSuccess("");
  }, [application]);

  // Auto-compute the commission from the returned amount and the percent.
  const returnedValue = Number.parseFloat(totalReturned);
  const percentValue = Number.parseFloat(finalPercent);
  const commission =
    Number.isFinite(returnedValue) && Number.isFinite(percentValue)
      ? Math.round((returnedValue * percentValue) / 100)
      : null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const payload: AdminApplicationUpdate = {
        status,
        total_returned: Number.isFinite(returnedValue) ? returnedValue : null,
        final_percent: Number.isFinite(percentValue) ? percentValue : null,
        total_commission: commission,
      };
      if (comment.trim().length > 0) {
        payload.comment = comment.trim();
      }
      await updateAdminApplication(application.id, payload);
      await onSaved();
      setComment("");
      setSuccess("Изменения успешно сохранены.");
    } catch (err: unknown) {
      setError(
        extractErrorMessage(err, "Не удалось сохранить изменения. Попробуйте снова."),
      );
    } finally {
      setSaving(false);
    }
  };

  return (

    <div className={`${CARD} p-5 sm:p-6`}>
      <h2 className={`text-lg ${HEADING} mb-4`}>Управление заявкой</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Статус</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={INPUT}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label} ({opt.value})
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 mb-1.5">
              Фактический возврат (₽)
            </span>
            <input
              type="number"
              min="0"
              step="1"
              value={totalReturned}
              onChange={(e) => setTotalReturned(e.target.value)}
              placeholder="0"
              className={INPUT}
            />
          </label>

          <label className="block">
            <span className="block text-sm font-medium text-slate-700 mb-1.5">
              Процент комиссии (%)
            </span>
            <input
              type="number"
              min="0"
              step="1"
              value={finalPercent}
              onChange={(e) => setFinalPercent(e.target.value)}
              placeholder="35"
              className={INPUT}
            />
          </label>
        </div>

        <div className={`${EMERALD_PANEL} rounded-xl px-4 py-3 flex items-center justify-between`}>
          <span className="text-sm font-medium">Комиссия к списанию</span>
          <span className="text-lg font-extrabold">
            {commission === null ? "—" : `${formatMoney(commission)} ₽`}
          </span>
        </div>

        <label className="block">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">
            Комментарий к статусу
          </span>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            placeholder="Добавьте запись в историю статусов"
            className={`${INPUT} resize-none`}
          />
        </label>

        {error && (
          <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2 bg-emerald-50/85 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3 text-sm">
            <Check className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <button type="submit" disabled={saving} className={`${PRIMARY_BTN} w-full`}>
          {saving ? (
            <span className="inline-flex items-center gap-2 justify-center">
              <Loader2 className="w-4 h-4 animate-spin" />
              Сохраняем…
            </span>
          ) : (
            "Сохранить изменения"
          )}
        </button>
      </form>
    </div>
  );
}


// ---- Tab 2: Clients directory ----

function ClientsTab() {
  const [clients, setClients] = useState<AdminClientItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [query, setQuery] = useState<string>("");

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await getAdminClients();
      setClients(Array.isArray(list) ? list : []);
    } catch (err: unknown) {
      setError(extractErrorMessage(err, "Не удалось загрузить список клиентов."));
      setClients([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadClients();
  }, [loadClients]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) =>
      [c.full_name, c.email, c.phone]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [clients, query]);

  return (
    <div className="space-y-4">
      <div className={`${CARD} p-4 flex flex-wrap items-center justify-between gap-3`}>
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по ФИО, email или телефону"
            className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
          />
        </div>
        <button
          type="button"
          onClick={loadClients}
          disabled={loading}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] border border-slate-200 rounded-xl px-4 py-2 hover:bg-blue-50 transition-colors disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          Обновить
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-[#1D4ED8]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className={`${CARD} p-8 text-center`}>
          <span className="mx-auto bg-blue-50 w-12 h-12 rounded-xl flex items-center justify-center mb-3">
            <Users className="w-5 h-5 text-[#1D4ED8]" />
          </span>
          <p className={`${HEADING}`}>Клиенты не найдены</p>
          <p className="text-sm text-slate-500 mt-1">
            Измените поисковый запрос или обновите список.
          </p>
        </div>
      ) : (
        <div className={`${CARD} overflow-hidden`}>
          <div className="hidden md:grid grid-cols-12 gap-3 px-5 py-3 border-b border-slate-200/80 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <span className="col-span-4">ФИО / Email</span>
            <span className="col-span-3">Телефон</span>
            <span className="col-span-2">Регистрация</span>
            <span className="col-span-1 text-right">Заявок</span>
            <span className="col-span-2 text-right">Возвраты</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {filtered.map((client) => (
              <li
                key={client.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 px-5 py-4 items-center"
              >
                <div className="md:col-span-4 min-w-0">
                  <p className="text-sm font-semibold text-[rgb(6,25,69)] truncate">
                    {client.full_name || "Без имени"}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{client.email}</p>
                </div>
                <div className="md:col-span-3 text-sm text-slate-700">
                  {client.phone || "—"}
                </div>
                <div className="md:col-span-2 text-sm text-slate-700">
                  {formatDate(client.created_at)}
                </div>
                <div className="md:col-span-1 md:text-right text-sm font-semibold text-[rgb(6,25,69)]">
                  {client.applications_count}
                </div>
                <div className="md:col-span-2 md:text-right text-sm font-semibold text-emerald-700">
                  {formatMoney(client.total_returned)} ₽
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}


// ---- Tab 3: Finance summary ----

function FinanceTab({ applications }: { applications: AdminApplication[] }) {
  const stats = useMemo(() => {
    const total = applications.length;
    const totalReturned = applications.reduce(
      (sum, a) => sum + (a.total_returned ?? 0),
      0,
    );
    const totalCommission = applications.reduce(
      (sum, a) => sum + (a.total_commission ?? 0),
      0,
    );
    // Average payout across the cases that actually have a return amount.
    const paidCases = applications.filter(
      (a) => (a.total_returned ?? 0) > 0,
    ).length;
    const avgReturn = paidCases > 0 ? Math.round(totalReturned / paidCases) : 0;

    // Per-bank breakdown: case count, returned sum and commission.
    const bankMap = new Map<
      string,
      { bank: string; count: number; returned: number; commission: number }
    >();
    for (const a of applications) {
      const key = a.bank || "—";
      const entry =
        bankMap.get(key) ??
        { bank: key, count: 0, returned: 0, commission: 0 };
      entry.count += 1;
      entry.returned += a.total_returned ?? 0;
      entry.commission += a.total_commission ?? 0;
      bankMap.set(key, entry);
    }
    const banks = Array.from(bankMap.values()).sort(
      (a, b) => b.returned - a.returned,
    );

    return { total, totalReturned, totalCommission, avgReturn, banks };
  }, [applications]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          icon={<Inbox className="w-5 h-5 text-[#1D4ED8]" />}
          label="Всего заявок"
          value={String(stats.total)}
        />
        <MoneyKpi
          icon={<Wallet className="w-5 h-5 text-emerald-600" />}
          label="Возвращено клиентам"
          value={formatMoney(stats.totalReturned)}
        />
        <MoneyKpi
          icon={<Percent className="w-5 h-5 text-emerald-600" />}
          label="Комиссия Vernicredit"
          value={formatMoney(stats.totalCommission)}
        />
        <MoneyKpi
          icon={<Coins className="w-5 h-5 text-emerald-600" />}
          label="Средний чек возврата"
          value={formatMoney(stats.avgReturn)}
        />
      </div>

      <div className={`${CARD} overflow-hidden`}>
        <div className="px-5 py-4 border-b border-slate-200/80 flex items-center gap-2">
          <Landmark className="w-5 h-5 text-[#1D4ED8]" />
          <h2 className={`text-lg ${HEADING}`}>Разбивка по банкам</h2>
        </div>

        {stats.banks.length === 0 ? (
          <p className="text-sm text-slate-500 px-5 py-8 text-center">
            Пока нет данных по банкам.
          </p>
        ) : (
          <>
            <div className="hidden md:grid grid-cols-12 gap-3 px-5 py-3 border-b border-slate-200/80 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <span className="col-span-4">Банк</span>
              <span className="col-span-2 text-right">Заявок</span>
              <span className="col-span-3 text-right">Возвраты</span>
              <span className="col-span-3 text-right">Комиссия</span>
            </div>
            <ul className="divide-y divide-slate-100">
              {stats.banks.map((bank) => (
                <li
                  key={bank.bank}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 px-5 py-4 items-center"
                >
                  <div className="md:col-span-4 text-sm font-semibold text-[rgb(6,25,69)] truncate">
                    {bank.bank}
                  </div>
                  <div className="md:col-span-2 md:text-right text-sm text-slate-700">
                    {bank.count}
                  </div>
                  <div className="md:col-span-3 md:text-right text-sm font-semibold text-emerald-700">
                    {formatMoney(bank.returned)} ₽
                  </div>
                  <div className="md:col-span-3 md:text-right text-sm font-semibold text-[rgb(6,25,69)]">
                    {formatMoney(bank.commission)} ₽
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

