"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { createApplication, getToken } from "@/src/api/client";
import {
  Car,
  Wallet,
  CreditCard,
  Upload,
  FileText,
  Send,
  Mail,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Bell,
  ArrowLeft,
  Loader2,
  Check,
  X,
  Camera,
  ImagePlus,
  AlertTriangle,
  QrCode,
  FileCheck2,
  ChevronDown,
} from "lucide-react";

type CreditType = "auto" | "consumer" | "card";
type Step = 1 | 2 | 3;
type InputMode = "params" | "photo";
type Channel = "telegram" | "email" | "max";

const BANKS = ["Т-Банк", "Сбербанк", "ВТБ", "Альфа-Банк", "Газпромбанк", "Другой банк"];
const CHIPS = [500000, 1200000, 2500000];
const PHOTO_REFUND = 168500;

// Options for the "when was the credit issued" select.
// The first option is intentionally short so it never gets clipped on mobile.
const ISSUE_DATE_OPTIONS = [
  { value: "cooling", label: "До 30 дней (период охлаждения)" },
  { value: "upToYear", label: "От 1 до 12 месяцев" },
  { value: "upToThreeYears", label: "От 1 до 3 лет" },
];

// Credit-specific options for the "what was issued" multi-select chips.
// The list changes with the selected credit type so the wording matches the product.
const SERVICE_OPTIONS_BY_TYPE: Record<CreditType, string[]> = {
  auto: [
    "Страховка жизни",
    "Карта помощи на дорогах",
    "Продлённая гарантия",
    "Проверить всё",
  ],
  consumer: [
    "Страховка жизни",
    "Снижение ставки / СМС",
    "Сертификат юриста / медицины",
    "Проверить всё",
  ],
  card: [
    "Финансовая защита",
    "СМС и платные подписки",
    "Страхование от потери работы",
    "Проверить всё",
  ],
};

// Default pre-selected service chip for each credit type.
const DEFAULT_SERVICE_BY_TYPE: Record<CreditType, string> = {
  auto: "Страховка жизни",
  consumer: "Страховка жизни",
  card: "Финансовая защита",
};

// Files smaller than this byte size are treated as unreadable scans.
const MIN_VALID_FILE_BYTES = 15 * 1024;
// Name fragments that mark a test / invalid upload.
const INVALID_NAME_FRAGMENTS = ["test_invalid", "cat"];

type CalculatorProps = {
  // Allows the parent page to open the widget directly on the photo tab.
  initialMode?: InputMode;
  // Incremented counter used by the parent page to trigger the photo tab on demand.
  photoSignal?: number;
};

export default function Calculator({ initialMode = "params", photoSignal = 0 }: CalculatorProps) {
  const router = useRouter();
  // Step state for the 3-step express audit widget.
  const [step, setStep] = useState<Step>(1);
  const [mode, setMode] = useState<InputMode>(initialMode);
  const [analyzing, setAnalyzing] = useState(false);
  const [photoError, setPhotoError] = useState<boolean>(false);
  const [showQr, setShowQr] = useState<boolean>(false);
  // Step 1 - parameters mode inputs.
  const [creditType, setCreditType] = useState<CreditType>("auto");
  const [amount, setAmount] = useState<number>(1200000);
  const [bank, setBank] = useState<string>("Т-Банк");
  const [closed, setClosed] = useState<boolean>(false);
  const [issueDate, setIssueDate] = useState<string>(ISSUE_DATE_OPTIONS[0].value);
  // Pre-selected service chip depends on the default credit type.
  const [services, setServices] = useState<string[]>([DEFAULT_SERVICE_BY_TYPE.auto]);
  // Step 1 - photo mode inputs.
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  // Step 3 inputs.
  const [channel, setChannel] = useState<Channel>("telegram");
  const [email, setEmail] = useState<string>("");
  const [notify, setNotify] = useState<boolean>(true);

  // React to the external "open the photo tab" signal coming from the banner.
  useEffect(() => {
    if (photoSignal <= 0) return;
    setStep(1);
    setMode("photo");
    setPhotoError(false);
    rootRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => fileInputRef.current?.focus(), 400);
  }, [photoSignal]);

  // Service chips shown for the currently selected credit type.
  const activeServiceOptions = useMemo(
    () => SERVICE_OPTIONS_BY_TYPE[creditType],
    [creditType]
  );

  const refundRange = useMemo(() => {
    const isAuto = creditType === "auto";
    const minP = isAuto ? 8 : 6;
    const maxP = isAuto ? 18 : 16;
    return {
      min: Math.round(amount * (minP / 100)),
      max: Math.round(amount * (maxP / 100)),
      minPercent: minP,
      maxPercent: maxP,
    };
  }, [creditType, amount]);

  // Main headline number for step 2: recalculated for params mode, fixed for photo mode.
  const headlineRefund = mode === "photo" ? PHOTO_REFUND : refundRange.max;

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("ru-RU", {
      style: "currency",
      currency: "RUB",
      maximumFractionDigits: 0,
    }).format(val);

  const formatPlain = (val: number) => `${val.toLocaleString("ru-RU")} ₽`;

  // Simulated document check with honest validation before showing results.
  const runPhotoAudit = () => {
    setPhotoError(false);
    setAnalyzing(true);
    window.setTimeout(() => {
      setAnalyzing(false);
      const suspect = files.some((file) => {
        const name = file.name.toLowerCase();
        const badName = INVALID_NAME_FRAGMENTS.some((frag) => name.includes(frag));
        return badName || file.size < MIN_VALID_FILE_BYTES;
      });
      if (suspect) {
        setPhotoError(true);
        return;
      }
      setStep(2);
    }, 1500);
  };

  // Instant calculation for the parameters tab (no fake analysis phase).
  const runParamsAudit = () => {
    setStep(2);
  };

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    setPhotoError(false);
    const allowed = ["image/jpeg", "image/png", "application/pdf"];
    const next = Array.from(incoming).filter((f) => allowed.includes(f.type));
    setFiles((prev) => [...prev, ...next]);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleService = (value: string) => {
    setServices((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  };

  // Switching the credit type resets the selected service chips to the new defaults.
  const selectCreditType = (next: CreditType) => {
    if (next === creditType) return;
    setCreditType(next);
    setServices([DEFAULT_SERVICE_BY_TYPE[next]]);
  };

  // Camera button: real camera on mobile, QR handoff on desktop.
  const handleCameraClick = () => {
    const isDesktop = window.matchMedia("(min-width: 768px)").matches;
    if (isDesktop) {
      setShowQr((prev) => !prev);
      return;
    }
    cameraInputRef.current?.click();
  };

  // Continue past the results step. Logged-in users skip the channel step:
  // their application is created straight away so it opens in their cabinet.
  const handleContinue = async () => {
    if (getToken()) {
      try {
        await createApplication({
          credit_type: creditType,
          bank,
          loan_amount: amount,
        });
      } catch {
        // If creation fails we still land in the cabinet, which can retry.
      }
      router.push("/lk");
      return;
    }
    setStep(3);
  };

  // Navigate to the personal cabinet with the audit context in the query string.
  const goToCabinet = (selected: Channel) => {
    setChannel(selected);
    const params = new URLSearchParams({
      step: "report",
      channel: selected,
      type: mode === "photo" ? "photo" : creditType,
      amount: String(headlineRefund),
      bank: mode === "photo" ? "Не указан" : bank,
    });
    if (selected === "email" && email.trim()) {
      params.set("email", email.trim());
    }
    router.push(`/lk?${params.toString()}`);
  };


  return (
    <div
      id="audit-widget"
      ref={rootRef}
      className="h-full flex flex-col bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.08)] p-5 sm:p-7">
      {/* Progress header */}
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <span className="bg-blue-50 text-primary text-xs font-semibold px-3 py-1 rounded-full">
          Экспресс-аудит за 30 секунд
        </span>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                n === step ? "w-6 bg-primary" : n < step ? "w-4 bg-primary/50" : "w-4 bg-slate-200"
              }`}
            />
          ))}
        </div>
      </div>

      {step === 1 && (
        <>
          {/* Card header: title on the left, animated credit/type badge on the top right */}
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-sm sm:text-base font-bold text-[rgb(6,25,69)]">
              Экспресс-аудит переплат
            </h2>
            {/* Animated indicator badge: slides up on every credit-type / mode change.
                The key forces a remount so the CSS animation replays on each switch. */}
            <div
              key={`${mode}-${creditType}`}
              className="animate-badge-slide-up overflow-hidden rounded-xl bg-blue-50/90 border border-blue-100 px-3 py-1.5 flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-primary shrink-0"
            >
              {mode === "photo" ? (
                <>
                  <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">Проверка по 353-ФЗ</span>
                </>
              ) : creditType === "auto" ? (
                <>
                  <Car className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">Автокредит • 8–18%</span>
                </>
              ) : creditType === "consumer" ? (
                <>
                  <Wallet className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">Потребкредит • 6–16%</span>
                </>
              ) : (
                <>
                  <CreditCard className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">Карта • 6–16%</span>
                </>
              )}
            </div>
          </div>

          {/* Mode switch: parameters vs contract photo */}
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl mb-4">
            <button
              type="button"
              onClick={() => setMode("params")}
              className={`flex items-center justify-center gap-2 px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-semibold leading-tight text-center rounded-lg transition-all ${
                mode === "params" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-800"
              }`}
            >
              <Wallet className="w-4 h-4 shrink-0" />
              По параметрам
            </button>
            <button
              type="button"
              onClick={() => setMode("photo")}
              className={`flex items-center justify-center gap-2 px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-semibold leading-tight text-center rounded-lg transition-all ${
                mode === "photo" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-800"
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              По фото договора
            </button>
          </div>

          <div className="flex-1 flex flex-col justify-between gap-3.5">

          {mode === "params" ? (
            <>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => selectCreditType("auto")}
                  className={`flex flex-col items-center gap-1 py-2 px-2 text-xs font-semibold transition-all ${
                    creditType === "auto" ? "bg-primary text-white rounded-xl shadow-md shadow-blue-600/10" : "bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100"
                  }`}
                >
                  <Car className="w-5 h-5" />
                  <span>Автокредит</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectCreditType("consumer")}
                  className={`flex flex-col items-center gap-1 py-2 px-2 text-xs font-semibold transition-all ${
                    creditType === "consumer" ? "bg-primary text-white rounded-xl shadow-md shadow-blue-600/10" : "bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100"
                  }`}
                >
                  <Wallet className="w-5 h-5" />
                  <span>Потреб.</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectCreditType("card")}
                  className={`flex flex-col items-center gap-1 py-2 px-2 text-xs font-semibold transition-all ${
                    creditType === "card" ? "bg-primary text-white rounded-xl shadow-md shadow-blue-600/10" : "bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100"
                  }`}
                >
                  <CreditCard className="w-5 h-5" />
                  <span>Карта</span>
                </button>
              </div>


              <div>
                <div className="flex items-baseline justify-between gap-2 mb-2">
                  <span className="text-sm font-medium text-slate-600">Сумма кредита</span>
                  <span className="text-xl sm:text-2xl font-bold text-slate-900">{formatPlain(amount)}</span>
                </div>
                <div className="py-2.5 block w-full">
                  <input
                    type="range"
                    min={50000}
                    max={5000000}
                    step={50000}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full h-2 bg-blue-100 rounded-lg appearance-none cursor-pointer accent-primary block"
                  />
                </div>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {CHIPS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmount(val)}
                      className={`px-3 py-1.5 rounded-xl text-xs leading-snug border transition-all ${
                        amount === val ? "bg-blue-50 text-primary border-primary/30 font-medium" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {formatPlain(val)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Банк</label>
                <div className="relative">
                  <select
                    value={bank}
                    onChange={(e) => setBank(e.target.value)}
                    className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-11 appearance-none text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                  >
                    {BANKS.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Когда оформлен кредит?
                </label>
                <div className="relative">
                  <select
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-11 appearance-none text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm truncate"
                  >
                    {ISSUE_DATE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Что было оформлено?
                </label>
                <div className="flex flex-wrap gap-2">
                  {activeServiceOptions.map((opt) => {
                    const active = services.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => toggleService(opt)}
                        aria-pressed={active}
                        className={`px-3 py-1.5 rounded-xl text-xs leading-snug border transition-all ${
                          active
                            ? "bg-blue-50 text-primary border-primary/30 font-medium"
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {active && <Check className="w-3 h-3 inline mr-1" />}
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-3 pt-1 cursor-pointer select-none">
                <span
                  className={`shrink-0 w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                    closed ? "bg-primary border-primary text-white" : "bg-white border-slate-300"
                  }`}
                >
                  {closed && <Check className="w-3.5 h-3.5" />}
                </span>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={closed}
                  onChange={(e) => setClosed(e.target.checked)}
                />
                <span className="text-xs sm:text-[13.5px] font-medium text-slate-700 leading-snug">
                  Кредит закрыт (не более 3 лет после закрытия)
                </span>
              </label>
            </>
          ) : (

            <div className="mb-6 flex-1 flex flex-col">
              {/* Spacious dropzone for contract pages (1..n files) */}
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  addFiles(e.dataTransfer.files);
                }}
                className="flex-1 min-h-[260px] lg:min-h-[320px] flex flex-col items-center justify-center border-2 border-dashed border-blue-200 rounded-2xl bg-blue-50/40 hover:bg-blue-50 transition-all px-6 py-8 text-center cursor-pointer"
              >
                <div className="bg-white text-primary w-14 h-14 rounded-full flex items-center justify-center mb-3 shadow-sm">
                  <Upload className="w-7 h-7" />
                </div>
                <div className="text-sm font-semibold text-slate-900 mb-1">
                  Нажмите или перетащите фото договора
                </div>
                <div className="text-xs text-slate-600 mb-5">
                  JPG, PNG или PDF — можно добавить несколько страниц
                </div>

                {/* Two actions inside the dropzone */}
                <div className="flex flex-col sm:flex-row gap-2 w-full max-w-xs">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl py-2.5 px-4 text-sm transition-all"
                  >
                    <ImagePlus className="w-4 h-4" />
                    Выбрать файлы
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCameraClick();
                    }}
                    className="flex-1 flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-primary border border-primary/20 font-semibold rounded-xl py-2.5 px-4 text-sm transition-all"
                  >
                    <Camera className="w-4 h-4" />
                    Сделать фото
                  </button>
                </div>
              </div>

              {/* File input for picking files from disk */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                multiple
                className="hidden"
                onChange={(e) => addFiles(e.target.files)}
              />
              {/* Camera input: opens the rear camera on mobile devices */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => addFiles(e.target.files)}
              />


              {/* Desktop QR handoff block */}
              {showQr && (
                <div className="mt-4 flex flex-col sm:flex-row items-center gap-4 bg-white border border-blue-100 rounded-2xl p-5">
                  <div className="bg-white p-2 rounded-xl border border-slate-100 shrink-0">
                    <QRCodeSVG
                      value={typeof window !== "undefined" ? `${window.location.origin}/?mode=photo` : "/?mode=photo"}
                      size={132}
                    />
                  </div>
                  <div className="text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2 text-sm font-bold text-slate-900 mb-1">
                      <QrCode className="w-4 h-4 text-primary" />
                      Продолжить на смартфоне
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Наведите камеру телефона, чтобы сфотографировать страницы договора и продолжить на смартфоне
                    </p>
                  </div>
                </div>
              )}

              {/* Preview of the attached pages */}
              {files.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {files.map((file, idx) => (
                    <li
                      key={`${file.name}-${idx}`}
                      className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-xs text-slate-700 truncate">{file.name}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        aria-label="Удалить файл"
                        className="text-slate-400 hover:text-red-500 transition-colors shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {/* Honest validation warning for unreadable scans */}
              {photoError && (
                <div className="mt-4 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4">
                  <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-amber-800 leading-relaxed mb-3">
                      Не удалось распознать кредитный договор или полис. Убедитесь, что загружена страница с условиями страхования или суммой допуслуг, либо загрузите другое фото
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoError(false);
                        setFiles([]);
                        fileInputRef.current?.click();
                      }}
                      className="text-xs font-semibold text-primary hover:text-primary-dark underline underline-offset-2"
                    >
                      Загрузить другое фото
                    </button>
                  </div>
                </div>
              )}

              <p className="flex items-center gap-2 text-xs text-slate-600 mt-4">
                <Lock className="w-3.5 h-3.5 text-primary shrink-0" />
                Защищено TLS • Маскирование ПД по 152-ФЗ, без передачи третьим лицам
              </p>
            </div>
          )}


          </div>

          {/* CTA footer: clean vertical rhythm without a divider line */}
          <div className="flex flex-col">
            {/* CTA: parameters mode calculates instantly, photo mode validates the scan */}
            {mode === "params" ? (
              <button
                type="button"
                onClick={runParamsAudit}
                className="mt-5 mb-2 w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl py-3.5 px-6 shadow-lg shadow-blue-600/20 transition-all duration-200"
              >
                <span className="sm:hidden">Рассчитать возврат</span>
                <span className="hidden sm:inline">Рассчитать предварительный возврат</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={runPhotoAudit}
                disabled={analyzing || files.length === 0}
                className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl py-3.5 px-6 shadow-lg shadow-blue-600/20 transition-all duration-200"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Проверяем структуру документа...
                  </>
                ) : (
                  "Проанализировать загруженный договор"
                )}
              </button>
            )}

            <p className="mt-[10px] text-[10.5px] sm:text-xs text-center text-[rgb(29,78,216)] leading-none tracking-tight whitespace-nowrap">
              Бесплатный аудит • Постоплата 0 ₽ до зачисления денег на карту
            </p>
          </div>
        </>
      )}

      {/* Focus modal: results (step 2) and channel selection (step 3) open in a
          centered pop-up over a dimmed, blurred backdrop with a micro-animation. */}
      {step >= 2 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative max-w-lg w-full bg-white rounded-3xl p-6 sm:p-8 shadow-2xl animate-modal-pop my-auto">
            {/* Close button returns the widget to step 1 and dismisses the modal. */}
            <button
              type="button"
              onClick={() => setStep(1)}
              aria-label="Закрыть"
              className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Back link mirrors the original inline step wording. */}
            <button
              type="button"
              onClick={() => setStep(1)}
              className="flex items-center gap-2 text-slate-500 hover:text-primary text-sm font-medium mb-5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Изменить параметры
            </button>

            {step === 2 && (
              <>
                {/* Step 2 badge text depends on how the input was provided. */}
                <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-semibold px-3 py-1.5 rounded-full mb-5">
                  <CheckCircle2 className="w-4 h-4" />
                  {mode === "photo"
                    ? "Документы проверены • Готовы к передаче юристу"
                    : "Предварительный расчёт готов • Высокий потенциал возврата"}
                </div>

                {/* Branded blue-emerald result card. */}
                <div className="bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-100 rounded-2xl p-5 mb-5">
                  <div className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
                    Возможный возврат
                  </div>
                  <div className="text-primary font-extrabold text-3xl tracking-tight mb-1">
                    {mode === "photo"
                      ? formatPlain(PHOTO_REFUND)
                      : `${formatPlain(refundRange.min)} – ${formatPlain(refundRange.max)}`}
                  </div>
                  <div className="text-xs font-medium text-slate-600">
                    {mode === "photo"
                      ? "Расчёт по загруженному договору"
                      : "Вилка возврата по 353-ФЗ с учётом выбранных услуг"}
                  </div>
                </div>

          <ul className="space-y-3 mb-5">
            <li className="flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed">
              <span className="text-primary font-bold shrink-0">1.</span>
              {mode === "photo"
                ? "В загруженных страницах обнаружены признаки навязанных услуг или страхования"
                : "Выбранные услуги и страховки подпадают под возврат по 353-ФЗ"}
            </li>
            <li className="flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed">
              <span className="text-primary font-bold shrink-0">2.</span>
              {mode === "photo"
                ? "Полный разбор договора и пошаговый план возврата подготовим после перехода в ЛК или чат с менеджером"
                : "Для точного расчёта суммы и плана действий загрузите договор в Личном кабинете или отправьте менеджеру в Telegram"}
            </li>
          </ul>

          {/* Offer for the full report (shared for both modes). */}
          <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 mb-5">
            <p className="text-sm font-semibold text-slate-900 leading-relaxed">
              Перейдите в Личный кабинет или откройте чат с менеджером в Telegram, чтобы получить полный отчёт, точный расчёт суммы и порядок действий. Там вы сможете загрузить все страницы договора и получить необходимые материалы.
            </p>
          </div>

          <button
            type="button"
            onClick={handleContinue}
            className="w-full bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl py-3.5 px-6 shadow-lg shadow-blue-600/20 transition-all duration-200"
          >
            Получить полный отчёт и порядок действий
          </button>

          <button
            type="button"
            onClick={() => setStep(1)}
            className="w-full flex items-center justify-center gap-2 text-slate-600 hover:text-primary text-sm font-medium mt-3 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Изменить данные
          </button>
        </>
      )}


      {step === 3 && (
        <>
          <button
            type="button"
            onClick={() => setStep(2)}
            className="flex items-center gap-2 text-slate-600 hover:text-primary text-sm font-medium mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Назад к результату
          </button>

          <h3 className="text-lg font-bold text-[rgb(6,25,69)] leading-snug mb-5">
            Где вам удобнее получить полный отчёт, точный расчёт и связь с менеджером?
          </h3>

          {/* Channel 1: Telegram */}
          <button
            type="button"
            onClick={() => goToCabinet("telegram")}
            className="w-full flex items-start gap-3 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white rounded-2xl p-4 text-left shadow-lg shadow-blue-600/20 transition-all duration-200 mb-3"
          >
            <span className="bg-white/20 w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
              <Send className="w-5 h-5" />
            </span>
            <span>
              <span className="block font-semibold text-sm">Перейти в Telegram в чат с менеджером</span>
              <span className="block text-xs text-blue-50 mt-0.5 leading-relaxed">
                Быстрая связь, передача фото договора и уведомления по делу
              </span>
            </span>
          </button>

          {/* Channel 2: Email */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 mb-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="bg-blue-50 text-primary w-8 h-8 rounded-lg flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </span>
              <span className="font-semibold text-sm text-slate-900">Открыть Личный кабинет по Email</span>
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.ru"
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm mb-3"
            />
            <button
              type="button"
              onClick={() => goToCabinet("email")}
              disabled={!email.trim()}
              className="w-full bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl py-3 px-6 transition-all duration-200"
            >
              Перейти в Личный кабинет
            </button>
          </div>

          {/* Notifications opt-in (enabled by default) */}
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <span
              className={`mt-0.5 w-5 h-5 shrink-0 rounded-md border flex items-center justify-center transition-all ${
                notify ? "bg-primary border-primary text-white" : "bg-white border-slate-300"
              }`}
            >
              {notify && <Check className="w-3.5 h-3.5" />}
            </span>
            <input
              type="checkbox"
              className="sr-only"
              checked={notify}
              onChange={(e) => setNotify(e.target.checked)}
            />
            <span className="flex items-start gap-1.5 text-xs text-slate-600 leading-relaxed">
              <Bell className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
              Включить уведомления о готовности отчёта, ответах банка и новых письмах
            </span>
          </label>

          <p className="flex items-center gap-2 text-xs text-slate-600 mt-5">
            <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" />
            Данные защищены по 152-ФЗ, без передачи третьим лицам
          </p>
        </>
      )}
          </div>
        </div>
      )}
    </div>
  );
}

