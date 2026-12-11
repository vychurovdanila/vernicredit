"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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
} from "lucide-react";

type CreditType = "auto" | "consumer" | "card";
type Step = 1 | 2 | 3;
type InputMode = "params" | "photo";
type Channel = "telegram" | "email";

const BANKS = ["Т-Банк", "Сбербанк", "ВТБ", "Альфа-Банк", "Газпромбанк", "Другой банк"];
const CHIPS = [500000, 1200000, 2500000];
const PHOTO_REFUND = 168500;

export default function Calculator() {
  const router = useRouter();

  // Step state for the 3-step express audit widget.
  const [step, setStep] = useState<Step>(1);
  const [mode, setMode] = useState<InputMode>("params");
  const [analyzing, setAnalyzing] = useState(false);

  // Step 1 - parameters mode inputs.
  const [creditType, setCreditType] = useState<CreditType>("auto");
  const [amount, setAmount] = useState<number>(1200000);
  const [bank, setBank] = useState<string>("Т-Банк");
  const [closed, setClosed] = useState<boolean>(false);

  // Step 1 - photo mode inputs.
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);

  // Step 3 inputs.
  const [channel, setChannel] = useState<Channel>("telegram");
  const [email, setEmail] = useState<string>("");
  const [notify, setNotify] = useState<boolean>(true);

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

  // Simulated 1.2s analysis animation before moving to the results step.
  const runAudit = () => {
    setAnalyzing(true);
    window.setTimeout(() => {
      setAnalyzing(false);
      setStep(2);
    }, 1200);
  };

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const allowed = ["image/jpeg", "image/png", "application/pdf"];
    const next = Array.from(incoming).filter((f) => allowed.includes(f.type));
    setFiles((prev) => [...prev, ...next].slice(0, 3));
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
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
    <div className="bg-white rounded-3xl shadow-[0_20px_50px_rgba(29,78,216,0.08)] border border-blue-100/80 p-6 sm:p-8">
      {/* Progress header */}
      <div className="flex items-center justify-between mb-6">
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
          {/* Mode switch: parameters vs contract photo */}
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => setMode("params")}
              className={`flex items-center justify-center gap-2 py-2.5 text-xs font-semibold rounded-lg transition-all ${
                mode === "params" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-800"
              }`}
            >
              <Wallet className="w-4 h-4" />
              По параметрам кредита
            </button>
            <button
              type="button"
              onClick={() => setMode("photo")}
              className={`flex items-center justify-center gap-2 py-2.5 text-xs font-semibold rounded-lg transition-all ${
                mode === "photo" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-800"
              }`}
            >
              <FileText className="w-4 h-4" />
              По фото договора
            </button>
          </div>

          {mode === "params" ? (
            <>
              <div className="grid grid-cols-3 gap-2 mb-6">
                <button
                  type="button"
                  onClick={() => setCreditType("auto")}
                  className={`flex flex-col items-center gap-1.5 py-3 px-2 text-xs font-semibold transition-all ${
                    creditType === "auto" ? "bg-primary text-white rounded-xl shadow-md shadow-blue-600/10" : "bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100"
                  }`}
                >
                  <Car className="w-5 h-5" />
                  <span>Автокредит</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreditType("consumer")}
                  className={`flex flex-col items-center gap-1.5 py-3 px-2 text-xs font-semibold transition-all ${
                    creditType === "consumer" ? "bg-primary text-white rounded-xl shadow-md shadow-blue-600/10" : "bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100"
                  }`}
                >
                  <Wallet className="w-5 h-5" />
                  <span>Потреб.</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreditType("card")}
                  className={`flex flex-col items-center gap-1.5 py-3 px-2 text-xs font-semibold transition-all ${
                    creditType === "card" ? "bg-primary text-white rounded-xl shadow-md shadow-blue-600/10" : "bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100"
                  }`}
                >
                  <CreditCard className="w-5 h-5" />
                  <span>Карта</span>
                </button>
              </div>

              <div className="mb-6">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-sm font-medium text-slate-600">Сумма кредита</span>
                  <span className="text-2xl font-bold text-slate-900">{formatPlain(amount)}</span>
                </div>
                <input
                  type="range"
                  min={50000}
                  max={5000000}
                  step={50000}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full h-2 bg-blue-100 rounded-lg appearance-none cursor-pointer accent-primary mb-4"
                />
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {CHIPS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmount(val)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all shrink-0 ${
                        amount === val ? "bg-blue-50 text-primary border-primary/30 font-medium" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {formatPlain(val)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-600 mb-2">Банк</label>
                <select
                  value={bank}
                  onChange={(e) => setBank(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                >
                  {BANKS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <label className="flex items-start gap-3 mb-6 cursor-pointer select-none">
                <span
                  className={`mt-0.5 w-5 h-5 shrink-0 rounded-md border flex items-center justify-center transition-all ${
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
                <span className="text-sm text-slate-600 leading-relaxed">
                  Кредит уже закрыт (до 3 лет) — проверим архивный договор
                </span>
              </label>
            </>
          ) : (
            <div className="mb-6">
              {/* Dropzone for 1-3 contract files */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  addFiles(e.dataTransfer.files);
                }}
                className="border-2 border-dashed border-blue-200 rounded-2xl bg-blue-50/40 hover:bg-blue-50 transition-all px-6 py-8 text-center cursor-pointer"
              >
                <div className="bg-white text-primary w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="text-sm font-semibold text-slate-900 mb-1">
                  Нажмите или перетащите фото договора
                </div>
                <div className="text-xs text-slate-600">JPG, PNG или PDF — до 3 файлов</div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                multiple
                className="hidden"
                onChange={(e) => addFiles(e.target.files)}
              />

              {files.length > 0 && (
                <ul className="mt-3 space-y-2">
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

              <p className="flex items-center gap-2 text-xs text-slate-600 mt-4">
                <Lock className="w-3.5 h-3.5 text-primary shrink-0" />
                Защищено TLS • Маскирование ПД по 152-ФЗ, без передачи третьим лицам
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={runAudit}
            disabled={analyzing}
            className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark disabled:opacity-80 text-white font-semibold rounded-xl py-3.5 px-6 shadow-lg shadow-blue-600/20 transition-all duration-200"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Анализируем договор…
              </>
            ) : (
              "Запустить бесплатный экспресс-аудит"
            )}
          </button>

          <p className="text-center text-xs text-slate-600 mt-4">
            Бесплатный аудит • Постоплата 0 ₽ до зачисления денег на карту
          </p>
        </>
      )}

      {step === 2 && (
        <>
          <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-semibold px-3 py-1.5 rounded-full mb-5">
            <CheckCircle2 className="w-4 h-4" />
            Аудит завершён • Высокий шанс возврата (94%)
          </div>

          <div className="bg-gradient-to-r from-blue-50 to-indigo-50/70 border border-blue-100 rounded-2xl p-5 mb-5">
            <div className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
              Возможный возврат
            </div>
            <div className="text-primary font-extrabold text-3xl tracking-tight mb-1">
              {formatCurrency(headlineRefund)}
            </div>
            <div className="text-xs font-medium text-slate-600">
              {mode === "photo"
                ? "Расчёт по загруженному договору"
                : `Вилка ${formatCurrency(refundRange.min)} — ${formatCurrency(refundRange.max)}`}
            </div>
          </div>

          <ul className="space-y-3 mb-5">
            <li className="flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed">
              <span className="text-primary font-bold shrink-0">1.</span>
              Навязанная услуга / страховка подпадает под 353-ФЗ
            </li>
            <li className="flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed">
              <span className="text-primary font-bold shrink-0">2.</span>
              Подготовлен план возврата и шаблон первой претензии
            </li>
          </ul>

          {/* Blurred teaser of the full report */}
          <div className="relative rounded-2xl border border-slate-200 bg-slate-50 p-4 mb-5 overflow-hidden">
            <div className="space-y-2 blur-[3px] select-none pointer-events-none" aria-hidden="true">
              <div className="h-2.5 w-3/4 bg-slate-300 rounded-full" />
              <div className="h-2.5 w-full bg-slate-300 rounded-full" />
              <div className="h-2.5 w-5/6 bg-slate-300 rounded-full" />
            </div>
            <div className="absolute inset-0 flex items-center justify-center bg-white/70 px-4">
              <p className="text-xs font-medium text-slate-600 text-center leading-relaxed">
                Подробный юридический разбор по пунктам договора и готовое заявление в банк доступны после регистрации
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStep(3)}
            className="w-full bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl py-3.5 px-6 shadow-lg shadow-blue-600/20 transition-all duration-200"
          >
            Открыть полный отчёт и шаблоны писем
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

          <h3 className="text-lg font-bold text-slate-900 leading-snug mb-5">
            Куда прислать полный отчёт и готовые письма в банк?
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
              <span className="block font-semibold text-sm">Продолжить через Telegram</span>
              <span className="block text-xs text-blue-50 mt-0.5 leading-relaxed">
                Мгновенный чат с экспертом и уведомления о статусе
              </span>
            </span>
          </button>

          {/* Channel 2: Email */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 mb-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="bg-blue-50 text-primary w-8 h-8 rounded-lg flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </span>
              <span className="font-semibold text-sm text-slate-900">Зарегистрироваться по Email</span>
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
              Получить доступ в ЛК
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
  );
}
