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

// ==== РЎРѕР·РґР°РЅРёРµ Р·Р°СЏРІРєРё ====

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

// ==== Р”РµР»Р°: РґРѕРєСѓРјРµРЅС‚С‹, СЃС‚СЂР°С‚РµРіРёСЏ, СЌС‚Р°РїС‹, Р·Р°РіСЂСѓР·РєР° ====

const AUDIT_CHECKLIST = [
  { key: "title", label: "РўРёС‚СѓР»СЊРЅС‹Р№ Р»РёСЃС‚ РґРѕРіРѕРІРѕСЂР°" },
  { key: "terms", label: "РРЅРґРёРІРёРґСѓР°Р»СЊРЅС‹Рµ СѓСЃР»РѕРІРёСЏ" },
  { key: "insurance", label: "Р—Р°СЏРІР»РµРЅРёРµ / РїРѕР»РёСЃ СЃС‚СЂР°С…РѕРІР°РЅРёСЏ" },
];

export function CaseDocumentsTab({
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

  // The "+ РќРѕРІР°СЏ Р·Р°СЏРІРєР°" action lives inside the "Р”РµР»Р°" tab header.
  const newApplicationButton = (
    <button
      type="button"
      onClick={onNewApplication}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] border border-slate-200 rounded-xl px-4 py-2 hover:bg-blue-50 transition-colors"
    >
      <Plus className="w-4 h-4" />
      РќРѕРІР°СЏ Р·Р°СЏРІРєР°
    </button>
  );

  if (!active) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className={`text-xl ${HEADING}`}>Р’Р°С€Рё РґРµР»Р°</h2>
          {newApplicationButton}
        </div>
        <div
          className={`${CARD} p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4`}
        >
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-[#1D4ED8]" />
            </span>
            <p className="text-slate-600 text-sm">РЈ РІР°СЃ РїРѕРєР° РЅРµС‚ Р°РєС‚РёРІРЅС‹С… РґРµР»</p>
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
    <div className="grid lg:grid-cols-3 gap-6 lg:gap-8 items-start">
      {/* Main column */}
      <div className="lg:col-span-2 space-y-6">
        {/* Tab header: title + the "+ РќРѕРІР°СЏ Р·Р°СЏРІРєР°" action moved here. */}
        <div className="flex items-center justify-between gap-3">
          <h2 className={`text-xl ${HEADING}`}>Р’Р°С€Рё РґРµР»Р°</h2>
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
        <h3 className={`text-lg ${HEADING}`}>РЎС‚СЂР°С‚РµРіРёСЏ РІРѕР·РІСЂР°С‚Р°</h3>
      </div>
      <p className="text-slate-500 text-sm mb-4">
        Р®СЂРёСЃС‚ РїРѕРґР±РµСЂС‘С‚ РѕСЃРЅРѕРІР°РЅРёСЏ РґР»СЏ РІРѕР·РІСЂР°С‚Р° Рё СЃРѕРіР»Р°СЃСѓРµС‚ С€Р°РіРё СЃ Р±Р°РЅРєРѕРј.
      </p>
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

// ---- РЈСЃР»РѕРІРёСЏ СЂР°Р±РѕС‚С‹ (РїРѕР±РѕС‡РЅР°СЏ РєР°СЂС‚РѕС‡РєР° РєРѕР»РѕРЅРєРё РґРµР») ----

export function TermsCard({ onUploadClick }: { onUploadClick?: () => void }) {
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
      <p className="text-sm text-slate-600 leading-relaxed mt-3">
        Р”РѕРіРѕРІРѕСЂ РЅР° СЃРѕРїСЂРѕРІРѕР¶РґРµРЅРёРµ Р±СѓРґРµС‚ СЃС„РѕСЂРјРёСЂРѕРІР°РЅ РїРѕСЃР»Рµ Р±РµСЃРїР»Р°С‚РЅРѕРіРѕ Р°СѓРґРёС‚Р° РґРѕРєСѓРјРµРЅС‚РѕРІ.
      </p>
      {onUploadClick && (
        <button
          type="button"
          onClick={onUploadClick}
          className={`${PRIMARY_BTN} w-full mt-4 inline-flex items-center justify-center gap-2`}
        >
          <Upload className="w-5 h-5" />
          Р—Р°РіСЂСѓР·РёС‚СЊ РґРѕРєСѓРјРµРЅС‚С‹
        </button>
      )}
    </div>
  );
}
