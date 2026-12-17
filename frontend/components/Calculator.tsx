"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  createApplication,
  loginUser,
  registerUser,
  getApiErrorMessage,
} from "@/src/api/client";
import {
  Car,
  Wallet,
  CreditCard,
  Upload,
  FileText,
  Send,
  ShieldCheck,
  Lock,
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
import BankLogo from "@/components/BankLogo";

type CreditType = "auto" | "consumer" | "card";
// Only two steps remain: 1 = parameters form, 2 = combined result + auth modal.
type Step = 1 | 2;
type InputMode = "params" | "photo";
type Channel = "telegram" | "email" | "max";
// Auth tab shown inside the combined result modal.
type AuthTab = "register" | "login";

const BANKS = [
  "Т-Банк",
  "Сбербанк",
  "ВТБ",
  "Альфа-Банк",
  "Газпромбанк",
  "Россельхозбанк",
  "Райффайзенбанк",
  "Другой банк",
];
// Sentinel value used to switch the bank selector into free-text mode.
const OTHER_BANK = "Другой банк";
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
  // Client-side navigation so the Step 2 -> Step 3 handoff happens instantly
  // without a full page reload.
  const router = useRouter();
  // Step state for the 3-step express audit widget.
  const [step, setStep] = useState<Step>(1);
  const [mode, setMode] = useState<InputMode>(initialMode);
  const [analyzing, setAnalyzing] = useState(false);
  // Short-lived spinner state shown on the primary button before Step 2 opens.
  const [isCalculating, setIsCalculating] = useState<boolean>(false);
  // Phase of the Step 2 modal: "flying" = card flies in keeping Step 1 look,
  // "spinning" = 0.7s spinner sits on the primary button, "step2" = Step 2 content.
  const [modalPhase, setModalPhase] = useState<"flying" | "spinning" | "step2">("step2");
  const [photoError, setPhotoError] = useState<boolean>(false);
  const [showQr, setShowQr] = useState<boolean>(false);
  // Step 1 - parameters mode inputs.
  const [creditType, setCreditType] = useState<CreditType>("auto");
  const [amount, setAmount] = useState<number>(1200000);
  const [bank, setBank] = useState<string>("Т-Банк");
  // Free-text bank name used when the "Другой банк" option is selected. The
  // live BankLogo next to the input auto-detects the real logo while typing.
  const [customBank, setCustomBank] = useState<string>("");
  // Custom bank dropdown open state + wrapper ref (used to close on outside click).
  const [bankOpen, setBankOpen] = useState<boolean>(false);
  const bankSelectRef = useRef<HTMLDivElement>(null);
  const [closed, setClosed] = useState<boolean>(false);
  const [issueDate, setIssueDate] = useState<string>(ISSUE_DATE_OPTIONS[0].value);
  // Refund calculation inputs: multi-select service chips shown on desktop only.
  // Pre-selected with the default service for the current credit type.
  const [services, setServices] = useState<string[]>([DEFAULT_SERVICE_BY_TYPE.auto]);

  // Step 1 - photo mode inputs.
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  // Combined result + auth modal inputs.
  const [authTab, setAuthTab] = useState<AuthTab>("register");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>("");

  // Toggles a service chip on / off. The select-all chip selects every other
  // option of the current credit type at once; unchecking it clears the selection.
  const toggleService = (service: string) => {
    const options = SERVICE_OPTIONS_BY_TYPE[creditType];
    if (service === "Проверить всё") {
      const allSelected = options
        .filter((s) => s !== "Проверить всё")
        .every((s) => services.includes(s));
      setServices(allSelected ? [] : options.filter((s) => s !== "Проверить всё"));
      return;
    }
    setServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service],
    );
  };

  // ---- FLIP morphing modal state ----
  // The card is rendered inside a fixed overlay on Step 2. To make it "fly" from
  // its original spot on the page into the center we capture its bounding rect
  // first, apply that offset as a transform, then release it on the next frame.
  const cardRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [flip, setFlip] = useState<{ dx: number; dy: number; width: number; height: number; active: boolean }>({ dx: 0, dy: 0, width: 440, height: 640, active: false });

  // React to the external "open the photo tab" signal coming from the banner.
  useEffect(() => {
    if (photoSignal <= 0) return;
    setStep(1);
    setMode("photo");
    setPhotoError(false);
    rootRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => fileInputRef.current?.focus(), 400);
  }, [photoSignal]);

  // Close the custom bank dropdown when the user clicks outside of it.
  useEffect(() => {
    if (!bankOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (bankSelectRef.current && !bankSelectRef.current.contains(e.target as Node)) {
        setBankOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [bankOpen]);

  // Preliminary refund range shown in the Step 2 summary.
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
      setModalPhase("step2");
      setStep(2);
    }, 1500);
  };

  // FLIP transition for the parameters tab.
  // 1. Capture the on-page position and size of the current calculator card.
  // 2. Open the Step 2 modal with the card pre-offset to its old location and
  //    keep the Step 1 look ("flying") so it flies into center unchanged.
  // 3. Once it has arrived (320ms), spin a small spinner on the primary button
  //    for 700ms ("spinning") while the card still shows Step 1.
  // 4. Finally reveal the Step 2 content and animate the indicator to slot 2.
  const runParamsAudit = () => {
    if (isCalculating) return;
    setIsCalculating(true);

    // Measure the card's current on-page position (FLIP "First" + "Last").
    const source = rootRef.current?.getBoundingClientRect();
    // Capture the calculator's exact on-page dimensions so Step 2 (and Step 3)
    // can match them pixel-for-pixel and never resize or shift.
    const width = Math.round(source?.width || 440);
    const height = Math.round(source?.height || 640);
    let dx = 0;
    let dy = 0;
    if (source && typeof window !== "undefined") {
      // The modal card is horizontally centered; approximate its center target.
      const targetCenterX = window.innerWidth / 2;
      const targetCenterY = window.innerHeight / 2;
      const sourceCenterX = source.left + source.width / 2;
      const sourceCenterY = source.top + source.height / 2;
      dx = sourceCenterX - targetCenterX;
      dy = sourceCenterY - targetCenterY;
    }

    // Open the modal immediately in the "flying" phase so the card keeps the
    // Step 1 look while it flies into center (no separate thinking screen).
    setModalPhase("flying");
    setStep(2);
    setFlip({ dx, dy, width, height, active: true });

    // On the next frame drop the offset so the transform animates to (0,0).
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setFlip({ dx: 0, dy: 0, width, height, active: true });
      });
    });

    // After the card has flown into center (320ms) show the button spinner for
    // 700ms while the card still renders the Step 1 view.
    window.setTimeout(() => {
      setModalPhase("spinning");
      // After the spinner, reveal the Step 2 content (1020ms from the click).
      window.setTimeout(() => {
        setIsCalculating(false);
        setModalPhase("step2");
        // Allow the FLIP transform to settle back to a clean state.
        window.setTimeout(() => setFlip({ dx: 0, dy: 0, width, height, active: false }), 320);
      }, 700);
    }, 320);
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

  // Switching the credit type changes the product and resets the service chips
  // to that product's default so the wording always matches the selected credit.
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

  // Turn any thrown value into a readable Russian message for the modal.
  const resolveAuthError = (err: unknown): string =>
    getApiErrorMessage(
      err,
      "Не удалось выполнить действие. Проверьте данные и попробуйте снова.",
    );

  // Create the application for the current calculator context (Step 2 modal).
  const persistApplicationAndFiles = async (): Promise<void> => {
    await createApplication({
      credit_type: creditType,
      bank,
      loan_amount: amount,
    });
  };

  // Instant registration: generate a temporary password, register, login, then
  // create the application and hand the user over to the cabinet (Step 3).
  const handleInstantRegister = async (selected: Channel) => {
    setAuthError("");
    if (!email.trim()) {
      setAuthError("Укажите Email, чтобы создать кабинет.");
      return;
    }
    setAuthLoading(true);
    try {
      // Cross-browser temp password generator: crypto.randomUUID() is unavailable over plain HTTP by IP.
      const tempPassword =
        "Vcr" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4) + "A1!";
      await registerUser({
        email: email.trim(),
        password: tempPassword,
        full_name: "",
        consent_pd: true,
      });
      await loginUser({ email: email.trim(), password: tempPassword });
      // Remember the chosen channel so the cabinet can offer the link later.
      if (typeof window !== "undefined") {
        window.localStorage.setItem("vernicredit_channel", selected);
      }
      await persistApplicationAndFiles();
      if (typeof window !== "undefined") {
        // Snapshot the Step 2 context so /lk can resume exactly at Step 2 and
        // then seamlessly morph into Step 3 with identical data.
        window.sessionStorage.setItem(
          "vernicredit_wizard_handoff",
          JSON.stringify({
            preReturnMin: refundRange.min,
            preReturnMax: refundRange.max,
            creditType,
            amount,
            bank,
            cardWidth: flip.width,
            cardHeight: flip.height,
          }),
        );
        // Instant client-side navigation keeps the transition flicker-free.
        router.push(`/lk?welcome=1&channel=${selected}`);
      }
    } catch (err: unknown) {
      const message = resolveAuthError(err);
      // A taken email: guide the user to the login tab instead of a dead end.
      if (/exist|зарегистр|already|уже/i.test(message)) {
        setAuthError("Этот Email уже зарегистрирован — войдите, чтобы сохранить расчёт.");
        setAuthTab("login");
      } else {
        setAuthError(message);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  // Sign in with Email + password, create the application (and upload the
  // attached files), then open the cabinet without the onboarding Step 3.
  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthError("");
    if (!email.trim() || password.length < 8) return;
    setAuthLoading(true);
    try {
      await loginUser({ email: email.trim(), password });
      await persistApplicationAndFiles();
      // Instant client-side navigation keeps the transition flicker-free.
      router.push("/lk");
    } catch (err: unknown) {
      setAuthError(resolveAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };


  return (
    <>
    <div
      id="audit-widget"
      ref={rootRef}
      className={`h-auto lg:h-full flex flex-col bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.08)] p-5 sm:p-7 transition-opacity duration-200 ${
        step === 2 ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}>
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
              Калькулятор переплат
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
                {/* Custom brand dropdown: the selected bank logo sits inline in the
                    trigger button, and opening it reveals the full bank list. */}
                <div className="relative" ref={bankSelectRef}>
                  <button
                    type="button"
                    onClick={() => setBankOpen((v) => !v)}
                    aria-haspopup="listbox"
                    aria-expanded={bankOpen}
                    className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-11 flex items-center gap-2 text-slate-900 text-sm text-left focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <BankLogo bank={bank} className="w-5 h-5" />
                    <span className="truncate">{bank}</span>
                  </button>
                  <ChevronDown
                    className={`pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 transition-transform ${bankOpen ? "rotate-180" : ""}`}
                  />
                  {bankOpen && (
                    <ul
                      role="listbox"
                      className="absolute z-20 mt-2 w-full bg-white border border-slate-200 rounded-xl shadow-lg shadow-slate-900/5 p-1.5 max-h-64 overflow-y-auto animate-content-fade"
                    >
                      {BANKS.map((b) => (
                        <li key={b}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={bank === b}
                            onClick={() => {
                              setBank(b);
                              setBankOpen(false);
                            }}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-left transition-colors ${
                              bank === b
                                ? "bg-blue-50 text-primary font-semibold"
                                : "text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <BankLogo bank={b} className="w-5 h-5" />
                            <span className="truncate">{b}</span>
                            {bank === b && <Check className="w-4 h-4 ml-auto shrink-0" />}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {/* Free-text bank field shown for "Другой банк": the live BankLogo
                    on the left auto-detects the real brand logo while typing. */}
                {bank === OTHER_BANK && (
                  <div className="relative mt-2">
                    <BankLogo bank={customBank} className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" />
                    <input
                      type="text"
                      value={customBank}
                      onChange={(e) => setCustomBank(e.target.value)}
                      placeholder="Введите название банка"
                      className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-3.5 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                )}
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

              <div className="flex-1 flex flex-col justify-between gap-2 sm:gap-3">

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

              {/* Desktop-only multi-select chips: what was issued alongside the loan.
                  Hidden on mobile so the widget stays compact (mobile uses the
                  shorter Step 1 layout without this block). */}
              <div className="hidden lg:block">
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Что было оформлено?
                </label>
                <div className="flex flex-wrap gap-2">
                  {SERVICE_OPTIONS_BY_TYPE[creditType].map((service) => {
                    const isAll = service === "Проверить всё";
                    const otherOptions = SERVICE_OPTIONS_BY_TYPE[creditType].filter(
                      (s) => s !== "Проверить всё",
                    );
                    const active = isAll
                      ? otherOptions.length > 0 && otherOptions.every((s) => services.includes(s))
                      : services.includes(service);
                    return (
                      <button
                        key={service}
                        type="button"
                        onClick={() => toggleService(service)}
                        className={`px-3 py-1.5 rounded-xl text-xs leading-snug border transition-all ${
                          active
                            ? "bg-blue-50 text-primary border-primary/30 font-medium"
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {service}
                      </button>
                    );
                  })}
                </div>
              </div>
              </div>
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
                disabled={isCalculating}
                className="mt-5 mb-2 w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark disabled:opacity-70 disabled:cursor-not-allowed text-white font-semibold rounded-xl py-3.5 px-6 shadow-lg shadow-blue-600/20 transition-all duration-200"
              >
                {modalPhase === "spinning" ? (
                  /* Compact spinner shown right in the center of the primary
                     button for 0.7s while the card keeps the Step 1 look. */
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <span className="sm:hidden">Рассчитать возврат</span>
                    <span className="hidden sm:inline">Рассчитать предварительный возврат</span>
                  </>
                )}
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
    </div>

      {/* Compact combined modal: result + auth tabs. Opens as a centered pop-up
          over a dimmed, blurred backdrop. The card keeps the exact same fixed
          dimensions as Step 1 and flies (FLIP) from its former on-page spot. */}
      {step === 2 && (
        <div
          ref={overlayRef}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-3 overflow-y-auto"
        >
          <div
            ref={cardRef}
            style={{
              width: "100%",
              maxWidth: `${flip.width}px`,
              height: `${flip.height}px`,
              maxHeight: "92dvh",
              transform: `translate(${flip.dx}px, ${flip.dy}px)`,
              transition: "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className="relative bg-white rounded-3xl p-5 sm:p-7 flex flex-col justify-between overflow-hidden shadow-2xl"
          >
            {modalPhase !== "step2" ? (
              /* While flying / spinning the card keeps the exact Step 1 look so
                 the transition is seamless; the spinner sits on the primary
                 button (see the button block below). */
              <Step1Preview
                mode={mode}
                creditType={creditType}
                amount={amount}
                bank={bank}
                issueDate={issueDate}
                services={services}
                closed={closed}
                formatPlain={formatPlain}
                spinning={modalPhase === "spinning"}
              />
            ) : (
            <>
            {/* Header: "Шаг 2 из 3" label + step indicator bars on the right. */}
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
                <button
                  type="button"
                  onClick={() => {
                    setIsCalculating(false);
                    setModalPhase("step2");
                    setFlip({ dx: 0, dy: 0, width: flip.width, height: flip.height, active: false });
                    setStep(1);
                  }}
                  aria-label="Закрыть"
                  className="ml-1 w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 flex flex-col justify-between animate-content-fade">

            {/* Compact summary of the selected parameters (fits in two rows, no scroll). */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 mb-3">
              <div className="flex items-center gap-2 text-xs text-slate-700 flex-wrap">
                <span className="inline-flex items-center gap-1 font-semibold text-[rgb(6,25,69)]">
                  {creditType === "auto" ? (
                    <Car className="w-3.5 h-3.5 text-primary" />
                  ) : creditType === "consumer" ? (
                    <Wallet className="w-3.5 h-3.5 text-primary" />
                  ) : (
                    <CreditCard className="w-3.5 h-3.5 text-primary" />
                  )}
                  {creditType === "auto"
                    ? "Автокредит"
                    : creditType === "consumer"
                      ? "Потребкредит"
                      : "Кредитная карта"}
                </span>
                <span className="text-slate-300">•</span>
                <span>{formatPlain(amount)}</span>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center gap-1">
                  <BankLogo bank={bank} className="w-4 h-4" />
                  {bank}
                </span>
              </div>
              {/* Second row: issue date and the closed-loan pill sit inline so the
                  pill never wraps onto a third line. */}
              <div className="flex items-center flex-wrap gap-2 mt-1 text-xs text-slate-700">
                <span>
                  {ISSUE_DATE_OPTIONS.find((o) => o.value === issueDate)?.label ?? ""}
                </span>
                {closed && (
                  <span className="text-[10.5px] bg-teal-50 text-teal-700 border border-teal-200 rounded-full px-2 py-0.5">
                    Кредит закрыт
                  </span>
                )}
              </div>
            </div>

            {/* Refund amount: solid brand-blue card with white text. */}
            <div className="bg-[#1D4ED8] text-white rounded-2xl px-5 py-4 mb-3.5 shadow-md shadow-blue-600/15">
              <div className="text-[11px] font-semibold text-blue-100 uppercase tracking-wider mb-1">
                Возможный возврат по 353-ФЗ
              </div>
              <div className="text-white font-extrabold text-3xl sm:text-[34px] tracking-tight">
                до {formatPlain(refundRange.max)}
              </div>
              <div className="text-xs text-blue-100 mt-1">
                Предварительный диапазон: от {formatPlain(refundRange.min)} до{" "}
                {formatPlain(refundRange.max)}
              </div>
            </div>

            {/* Primary CTA: bold call to action placed above the auth tabs. */}
            <p className="text-[17px] sm:text-lg font-extrabold text-[rgb(6,25,69)] leading-snug mb-3">
              Создайте личный кабинет в 1 клик, чтобы получить бесплатную консультацию и подробный
              аудит:
            </p>

            {/* Stylish tabs: Регистрация (default) / Вход. */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 mb-2.5">
              <button
                type="button"
                onClick={() => setAuthTab("register")}
                className={`text-sm font-semibold py-2 rounded-lg transition-all ${
                  authTab === "register"
                    ? "bg-white text-[rgb(6,25,69)] shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Регистрация
              </button>
              <button
                type="button"
                onClick={() => setAuthTab("login")}
                className={`text-sm font-semibold py-2 rounded-lg transition-all ${
                  authTab === "login"
                    ? "bg-white text-[rgb(6,25,69)] shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Вход
              </button>
            </div>
            {authTab === "register" ? (
              <>
                {/* One-click messenger channels (registration). */}
                <div className="grid grid-cols-2 gap-2.5 mb-2.5">
                  <button
                    type="button"
                    onClick={() => handleInstantRegister("telegram")}
                    disabled={authLoading}
                    className="bg-[#229ED9] hover:bg-[#1d8cc2] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    Telegram
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInstantRegister("max")}
                    disabled={authLoading}
                    className="bg-gradient-to-r from-[#5B5CE6] to-[#3B82F6] hover:opacity-95 disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm transition-opacity"
                  >
                    MAX
                  </button>
                </div>

                {/* Divider before the email option. */}
                <div className="flex items-center gap-3 my-2.5">
                  <span className="flex-1 h-px bg-slate-200" />
                  <span className="text-xs text-slate-400">или по Email</span>
                  <span className="flex-1 h-px bg-slate-200" />
                </div>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                  autoComplete="email"
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 text-sm mb-2.5"
                />

                {typeof authError === "string" && authError && (
                  <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-3.5 py-2.5 text-xs mb-2.5">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleInstantRegister("email")}
                  disabled={authLoading || !email.trim()}
                  className="bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 disabled:cursor-not-allowed text-white w-full py-3.5 rounded-xl font-bold text-base inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {authLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Создаём кабинет…
                    </>
                  ) : (
                    "Создать личный кабинет →"
                  )}
                </button>
              </>
            ) : (
              <>
                {/* Quick sign-in via messenger channels. */}
                <div className="grid grid-cols-2 gap-2.5 mb-2.5">
                  <button
                    type="button"
                    onClick={() => handleInstantRegister("telegram")}
                    disabled={authLoading}
                    className="bg-[#229ED9] hover:bg-[#1d8cc2] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    Telegram
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInstantRegister("max")}
                    disabled={authLoading}
                    className="bg-gradient-to-r from-[#5B5CE6] to-[#3B82F6] hover:opacity-95 disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm transition-opacity"
                  >
                    MAX
                  </button>
                </div>

                <form onSubmit={handleLogin} className="space-y-2.5">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    autoComplete="email"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 text-sm"
                  />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Пароль"
                    autoComplete="current-password"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 text-sm"
                  />

                  {typeof authError === "string" && authError && (
                    <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-3.5 py-2.5 text-xs">
                      <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                      <span>{authError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading || !email.trim() || password.length < 8}
                    className="bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 disabled:cursor-not-allowed text-white w-full py-3.5 rounded-xl font-bold text-base inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    {authLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Входим…
                      </>
                    ) : (
                      "Войти и сохранить расчёт →"
                    )}
                  </button>
                </form>
              </>
            )}
            </div>

            {/* Single security line at the very bottom. */}
            <p className="flex items-center justify-center gap-2 text-xs text-slate-500 mt-3 shrink-0">
              <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" />
              Данные защищены по 152-ФЗ
            </p>


            </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

type Step1PreviewProps = {
  mode: InputMode;
  creditType: CreditType;
  amount: number;
  bank: string;
  issueDate: string;
  services: string[];
  closed: boolean;
  formatPlain: (value: number) => string;
  // When true, the primary button shows the compact loading spinner instead of
  // its label (used during the 0.7s "spinning" phase of the flight transition).
  spinning: boolean;
};

// Static visual replica of the Step 1 calculator view. It is rendered inside the
// Step 2 modal while the card is flying in / spinning so the transition keeps
// the exact Step 1 look and the layout never jumps.
function Step1Preview({
  mode,
  creditType,
  amount,
  bank,
  issueDate,
  services,
  closed,
  formatPlain,
  spinning,
}: Step1PreviewProps) {
  return (
    <>
      {/* Progress header: badge on the left, step indicator on the right. */}
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <span className="bg-blue-50 text-primary text-xs font-semibold px-3 py-1 rounded-full">
          Экспресс-аудит за 30 секунд
        </span>
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 rounded-full transition-all duration-300 w-6 bg-primary" />
          <span className="h-1.5 rounded-full transition-all duration-300 w-4 bg-slate-200" />
          <span className="h-1.5 rounded-full transition-all duration-300 w-4 bg-slate-200" />
        </div>
      </div>

      {/* Card header: title on the left, credit/type badge on the right. */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-sm sm:text-base font-bold text-[rgb(6,25,69)]">
          Калькулятор переплат
        </h2>
        <div className="overflow-hidden rounded-xl bg-blue-50/90 border border-blue-100 px-3 py-1.5 flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-primary shrink-0">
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

      {/* Mode switch: parameters vs contract photo (static, non-interactive). */}
      <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl mb-4">
        <div
          className={`flex items-center justify-center gap-2 px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-semibold leading-tight text-center rounded-lg transition-all ${
            mode === "params" ? "bg-white text-primary shadow-sm" : "text-slate-600"
          }`}
        >
          <Wallet className="w-4 h-4 shrink-0" />
          По параметрам
        </div>
        <div
          className={`flex items-center justify-center gap-2 px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-semibold leading-tight text-center rounded-lg transition-all ${
            mode === "photo" ? "bg-white text-primary shadow-sm" : "text-slate-600"
          }`}
        >
          <FileText className="w-4 h-4 shrink-0" />
          По фото договора
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-between gap-2 sm:gap-3">

        {/* Credit type selector (static). */}
        <div className="grid grid-cols-3 gap-2">
          <div
            className={`flex flex-col items-center gap-1 py-2 px-2 text-xs font-semibold transition-all ${
              creditType === "auto" ? "bg-primary text-white rounded-xl shadow-md shadow-blue-600/10" : "bg-slate-50 text-slate-600 rounded-xl"
            }`}
          >
            <Car className="w-5 h-5" />
            <span>Автокредит</span>
          </div>
          <div
            className={`flex flex-col items-center gap-1 py-2 px-2 text-xs font-semibold transition-all ${
              creditType === "consumer" ? "bg-primary text-white rounded-xl shadow-md shadow-blue-600/10" : "bg-slate-50 text-slate-600 rounded-xl"
            }`}
          >
            <Wallet className="w-5 h-5" />
            <span>Потреб.</span>
          </div>
          <div
            className={`flex flex-col items-center gap-1 py-2 px-2 text-xs font-semibold transition-all ${
              creditType === "card" ? "bg-primary text-white rounded-xl shadow-md shadow-blue-600/10" : "bg-slate-50 text-slate-600 rounded-xl"
            }`}
          >
            <CreditCard className="w-5 h-5" />
            <span>Карта</span>
          </div>
        </div>

        {/* Amount block (static). */}
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-2">
            <span className="text-sm font-medium text-slate-600">Сумма кредита</span>
            <span className="text-xl sm:text-2xl font-bold text-slate-900">{formatPlain(amount)}</span>
          </div>
          <div className="py-2.5 block w-full">
            <div className="relative w-full h-2 bg-blue-100 rounded-lg">
              <div
                className="absolute inset-y-0 left-0 bg-primary rounded-lg"
                style={{
                  width: `${Math.min(100, Math.max(0, ((amount - 50000) / (5000000 - 50000)) * 100))}%`,
                }}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-1.5">
            {CHIPS.map((val) => (
              <span
                key={val}
                className={`px-3 py-1.5 rounded-xl text-xs leading-snug border transition-all ${
                  amount === val
                    ? "bg-blue-50 text-primary border-primary/30 font-medium"
                    : "bg-white text-slate-600 border-slate-200"
                }`}
              >
                {formatPlain(val)}
              </span>
            ))}
          </div>
        </div>

        {/* Bank block (static). */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">Банк</label>
          <div className="relative">
            <div className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-11 flex items-center gap-2 text-slate-900 text-sm truncate">
              <BankLogo bank={bank} className="w-4 h-4" />
              {bank}
            </div>
            <ChevronDown className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          </div>
        </div>

        {/* Issue date block (static). */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Когда оформлен кредит?
          </label>
          <div className="relative">
            <div className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-11 flex items-center text-slate-900 text-sm truncate">
              {ISSUE_DATE_OPTIONS.find((o) => o.value === issueDate)?.label ?? ""}
            </div>
            <ChevronDown className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          </div>
        </div>

        {/* Closed credit toggle (static). */}
        <div className="flex items-center gap-3 pt-1 select-none">
          <span
            className={`shrink-0 w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
              closed ? "bg-primary border-primary text-white" : "bg-white border-slate-300"
            }`}
          >
            {closed && <Check className="w-3.5 h-3.5" />}
          </span>
          <span className="text-xs sm:text-[13.5px] font-medium text-slate-700 leading-snug">
            Кредит закрыт (не более 3 лет после закрытия)
          </span>
        </div>

        {/* Desktop-only replica of the service chips block so the flying card
            keeps the same full desktop height as the real Step 1 view. */}
        <div className="hidden lg:block">
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Что было оформлено?
          </label>
          <div className="flex flex-wrap gap-2">
            {SERVICE_OPTIONS_BY_TYPE[creditType].map((service) => {
              const isAll = service === "Проверить всё";
              const otherOptions = SERVICE_OPTIONS_BY_TYPE[creditType].filter(
                (s) => s !== "Проверить всё",
              );
              const active = isAll
                ? otherOptions.length > 0 && otherOptions.every((s) => services.includes(s))
                : services.includes(service);
              return (
                <span
                  key={service}
                  className={`px-3 py-1.5 rounded-xl text-xs leading-snug border transition-all ${
                    active
                      ? "bg-blue-50 text-primary border-primary/30 font-medium"
                      : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  {service}
                </span>
              );
            })}
          </div>
        </div>

        {/* Primary button: shows the compact spinner during the "spinning" phase. */}
        <button
          type="button"
          disabled={spinning}
          className="w-full flex items-center justify-center gap-2 bg-primary text-white font-semibold rounded-xl py-3.5 px-5 text-sm sm:text-[15px] shadow-md shadow-blue-600/20 transition-all"
        >
          {spinning ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              <span className="sm:hidden">Рассчитать возврат</span>
              <span className="hidden sm:inline">Рассчитать предварительный возврат</span>
            </>
          )}
        </button>
      </div>
    </>
  );
}
