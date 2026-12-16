"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  FileText,
  Home,
  Loader2,
  Plus,
  Send,
  ShieldCheck,
  Upload,
} from "lucide-react";
import {
  createApplication,
  type Application,
  type ApplicationDocument,
  type CreditType,
} from "@/src/api/client";
import {
  CARD,
  EMERALD_PANEL,
  HEADING,
  PRIMARY_BTN,
  STAGES,
  creditTypeLabel,
  docTypeLabel,
  extractErrorMessage,
  formatDate,
  formatRub,
  stageForStatus,
  statusBadgeClass,
  statusLabel,
} from "./types";

// ==== Создание заявки ====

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

export function CreateApplicationCard({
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

// ==== Дела: документы, стратегия, этапы, загрузка ====

const AUDIT_CHECKLIST = [
  { key: "title", label: "Титульный лист договора" },
  { key: "terms", label: "Индивидуальные условия" },
  { key: "insurance", label: "Заявление / полис страхования" },
];

export function CaseDocumentsTab({
  applications,
  onUpload,
  onSubmit,
  onError,
  onActionComplete,
  onNewApplication,
  onOpenProfile,
}: {
  applications: Application[];
  onUpload: (applicationId: number, file: File) => Promise<ApplicationDocument>;
  onSubmit: (applicationId: number) => Promise<Application>;
  onError: (message: string) => void;
  onActionComplete: () => void;
  onNewApplication: () => void;
  onOpenProfile?: () => void;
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
      <div className="max-w-3xl mx-auto space-y-6 pt-5 sm:pt-0">
        <div className="flex items-center justify-between gap-3">
          <h2 className={`text-xl ${HEADING}`}>Ваши дела</h2>
          {newApplicationButton}
        </div>
        <div
          className={`${CARD} p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4`}
        >
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-[#1D4ED8]" />
            </span>
            <p className="text-slate-600 text-sm">У вас пока нет активных дел</p>
          </div>
          {newApplicationButton}
        </div>
      </div>
    );
  }

  const hasDocMatching = (needle: string) =>
    (active.documents ?? []).some((d) =>
      `${d.doc_type}`.toLowerCase().includes(needle),
    );

  return (
    <div className="grid lg:grid-cols-3 gap-6 lg:gap-8 items-start pt-5 sm:pt-0">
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
        <StageTracker
          status={active.status}
          onUploadClick={scrollToUpload}
          onOpenProfile={onOpenProfile}
        />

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
                    {done ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Circle className="w-2.5 h-2.5 fill-current" />
                    )}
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

function StageTracker({
  status,
  onUploadClick,
  onOpenProfile,
}: {
  status: string;
  onUploadClick?: () => void;
  onOpenProfile?: () => void;
}) {
  const currentStage = stageForStatus(status);

  // While the application sits in "new"/"audit" the express calc (step 01) is
  // already finished, so it is rendered as done even though stageForStatus
  // would otherwise mark it as the current one.
  const forceStepOneDone = status === "new" || status === "audit";

  // Route a click on the current step to its target section in the cabinet.
  const handleCurrentClick = (stageId: number) => {
    if (stageId === 2) {
      onUploadClick?.();
    } else if (stageId === 3) {
      onUploadClick?.();
    } else if (stageId === 4) {
      onOpenProfile?.();
    }
  };

  return (
    <div className={`${CARD} p-5 sm:p-7`}>
      <h3 className={`text-lg ${HEADING} mb-5`}>Этапы дела</h3>
      <ol className="space-y-4">
        {STAGES.map((stage, idx) => {
          const isDone = forceStepOneDone ? stage.id === 1 : stage.id < currentStage;
          const isCurrent = forceStepOneDone
            ? stage.id === 2
            : stage.id === currentStage;
          const clickable = isCurrent && (stage.id === 2 || stage.id === 3 || stage.id === 4);
          return (
            <li key={stage.id} className="flex items-start gap-3.5">
              <div className="relative flex flex-col items-center shrink-0">
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all text-sm font-extrabold ${
                    isDone
                      ? "bg-[#1D4ED8] opacity-60 text-white"
                      : isCurrent
                        ? "bg-[#1D4ED8] ring-4 ring-blue-100 text-white"
                        : "bg-slate-100 text-slate-400 font-extrabold text-sm"
                  }`}
                >
                  <span className={isCurrent ? "animate-pulse" : undefined}>
                    {String(stage.id).padStart(2, "0")}
                  </span>
                </span>
                {idx < STAGES.length - 1 && (
                  <span
                    className={`w-0.5 h-6 my-1 rounded-full ${
                      isDone ? "bg-[#1D4ED8] opacity-60" : "bg-slate-200"
                    }`}
                  />
                )}
              </div>
              <div
                className={`flex-1 mt-1 ${
                  clickable
                    ? "cursor-pointer hover:bg-blue-50/70 rounded-xl p-1.5 -m-1.5 transition-colors"
                    : ""
                }`}
                onClick={clickable ? () => handleCurrentClick(stage.id) : undefined}
                role={clickable ? "button" : undefined}
                tabIndex={clickable ? 0 : undefined}
              >
                <div className="flex items-center gap-1.5">
                  <p
                    className={`text-[15px] font-extrabold ${
                      isDone
                        ? "text-[#1D4ED8] opacity-60"
                        : isCurrent
                          ? "text-[#1D4ED8] animate-pulse"
                          : "text-slate-400"
                    }`}
                  >
                    {stage.title}
                  </p>
                  {clickable && (
                    <span className="text-[#1D4ED8] text-sm font-bold">→</span>
                  )}
                </div>
                <p
                  className={`text-xs ${
                    isCurrent
                      ? "text-[#1D4ED8] font-medium"
                      : isDone
                        ? "text-[#1D4ED8] opacity-60"
                        : "text-slate-500"
                  }`}
                >
                  {stage.desc}
                </p>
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

// ---- Условия работы (побочная карточка колонки дел) ----

export function TermsCard({ onUploadClick }: { onUploadClick?: () => void }) {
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
