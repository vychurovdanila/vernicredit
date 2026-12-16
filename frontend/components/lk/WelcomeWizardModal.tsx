"use client";

import React, { useEffect, useState } from "react";
import {
  BadgeCheck,
  Calculator,
  Download,
  FileText,
  Loader2,
  MessageCircle,
  Smartphone,
  Upload,
  X,
} from "lucide-react";
import { HEADING, formatRub, isIosSafari, isStandalonePwa, type WizardHandoff } from "./types";

const CREDIT_TYPE_TEXT: Record<string, string> = {
  auto: "Автокредит",
  consumer: "Потребкредит",
  card: "Кредитная карта",
};

export function WelcomeOnboarding({ onClose }: { onClose: () => void }) {
  const points = [
    {
      Icon: Upload,
      title: "Загрузка договора",
      desc: "Прикрепите фото или PDF страниц кредита для точного аудита.",
      emerald: false,
    },
    {
      Icon: Calculator,
      title: "Расчёт юриста за 15 минут",
      desc: "Эксперт проверит условия банка и рассчитает точную сумму возврата.",
      emerald: false,
    },
    {
      Icon: MessageCircle,
      title: "Чат с персональным менеджером",
      desc: "Задавайте вопросы прямо в кабинете, в Telegram или MAX.",
      emerald: false,
    },
    {
      Icon: FileText,
      title: "Документооборот",
      desc: "Составление корреспонденции и заявлений в банк.",
      emerald: false,
    },
    {
      Icon: BadgeCheck,
      title: "Готовые документы и выплата",
      desc: "Получите выверенные заявления в банк и зачисление денег на карту.",
      emerald: true,
    },
  ];

  const [handoff] = useState<WizardHandoff | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.sessionStorage.getItem("vernicredit_wizard_handoff");
      return raw ? (JSON.parse(raw) as WizardHandoff) : null;
    } catch {
      return null;
    }
  });

  const [wizardPhase, setWizardPhase] = useState<2 | 3>(2);

  useEffect(() => {
    const timer = window.setTimeout(() => setWizardPhase(3), 500);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    // Fixed full-screen modal overlay above the tab bar (z-40) and header (z-20).
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-3 overflow-y-auto">
      <div
        style={{
          width: "100%",
          maxWidth: `${handoff?.cardWidth || 440}px`,
          height: `${handoff?.cardHeight || 600}px`,
          // Keep the card inside mobile viewports that have a bottom address bar.
          maxHeight: "calc(100dvh - 24px)",
        }}
        className="relative bg-white rounded-3xl p-5 sm:p-7 flex flex-col overflow-hidden shadow-2xl"
      >
      {wizardPhase === 2 ? (
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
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

          <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 mb-3">
            <div className="flex items-center gap-2 text-xs text-slate-700 flex-wrap">
              <span className="font-semibold text-[rgb(6,25,69)]">
                {CREDIT_TYPE_TEXT[handoff?.creditType ?? "auto"] ?? "Автокредит"}
              </span>
              <span className="text-slate-300">•</span>
              <span>{formatRub(handoff?.amount ?? 0)} ₽</span>
              <span className="text-slate-300">•</span>
              <span>{handoff?.bank ?? "Банк"}</span>
            </div>
          </div>

          <div className="bg-[#1D4ED8] text-white rounded-2xl px-5 py-4 mb-3.5 shadow-md shadow-blue-600/15">
            <div className="text-[11px] font-semibold text-blue-100 uppercase tracking-wider mb-1">
              Возможный возврат по 353-ФЗ
            </div>
            <div className="text-white font-extrabold text-3xl sm:text-[34px] tracking-tight">
              до {formatRub(handoff?.preReturnMax ?? 0)} ₽
            </div>
            <div className="text-xs text-blue-100 mt-1">
              Предварительный диапазон: от {formatRub(handoff?.preReturnMin ?? 0)} до{" "}
              {formatRub(handoff?.preReturnMax ?? 0)} ₽
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center">
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              Кабинет создан, завершаем настройку...
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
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

          <h2 className={`text-xl mb-1 ${HEADING}`}>Добро пожаловать в кабинет!</h2>
          <p className="text-sm text-slate-500 mb-3">
            Заявка создана. Здесь вы управляете возвратом:
          </p>

          <div className="flex-1 overflow-y-auto space-y-2">
            {points.map(({ Icon, title, desc, emerald }) => (
              <div
                key={title}
                className={`flex items-start gap-3 rounded-2xl px-3 py-2 ${
                  emerald
                    ? "bg-emerald-50/85 border border-emerald-200"
                    : "bg-slate-50 border border-slate-200/80"
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    emerald ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-[#1D4ED8]"
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </span>
                <div>
                  <p className="font-semibold text-sm text-[rgb(6,25,69)]">{title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-3 w-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold rounded-xl px-6 py-3 transition-all duration-200"
          >
            Понятно
          </button>
        </div>
      )}
      </div>
    </div>
  );
}

const PWA_POPUP_KEY = "vernicredit_pwa_popup_dismissed";
const PWA_POPUP_DELAY_MS = 120000;

export function InstallPopup({
  canInstallApp,
  onInstallApp,
  hasCompletedAction,
}: {
  canInstallApp: boolean;
  onInstallApp: () => Promise<void>;
  hasCompletedAction: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const [ios, setIos] = useState(false);
  const [showIosHint, setShowIosHint] = useState(false);

  useEffect(() => {
    if (!hasCompletedAction) return;
    if (isStandalonePwa()) return;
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
    <div className="fixed inset-x-0 bottom-0 z-50 p-4 sm:p-6">
      <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 shadow-2xl p-5">
        <div className="flex items-start gap-3">
          <span className="bg-blue-100 w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5 text-[#1D4ED8]" />
          </span>
          <div className="flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-[rgb(6,25,69)]">
                Установите Vernicredit на телефон
              </p>
              <button
                type="button"
                onClick={dismiss}
                aria-label="Закрыть"
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Мгновенные статусы по делу, быстрый чат с юристом и документы в 1 касание.
            </p>
          </div>
        </div>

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
          className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold px-6 py-3 shadow-lg shadow-blue-600/25 transition-colors"
        >
          <Download className="w-4 h-4" />
          Установить
        </button>

        {!canInstallApp && showIosHint && (
          <p className="mt-3 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 leading-relaxed">
            {ios ? (
              <>
                Нажмите <span className="font-semibold">«Поделиться»</span> в Safari, затем{" "}
                <span className="font-semibold">«На экран Домой»</span>.
              </>
            ) : (
              <>Откройте меню браузера и выберите «Установить приложение».</>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
