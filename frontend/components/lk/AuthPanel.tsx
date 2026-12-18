"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Check, CheckCircle2, Loader2, Send, ShieldCheck } from "lucide-react";
import { loginUser, registerUser } from "@/src/api/client";
import {
  CARD,
  EMERALD_PANEL,
  HEADING,
  PRIMARY_BTN,
  extractErrorMessage,
  type AuthTab,
} from "./types";

export function AuthPanel({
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
  const [tab, setTab] = useState<AuthTab>(defaultTab);
  const [email, setEmail] = useState<string>(defaultEmail);
  const [password, setPassword] = useState<string>("");
  const [fullName, setFullName] = useState<string>("");
  const [consent, setConsent] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [channelHint, setChannelHint] = useState<string>("");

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

      <div className={`${CARD} p-5 sm:p-7`}>
        <div className="grid grid-cols-2 gap-2.5 mb-3">
          <button
            type="button"
            onClick={() =>
              setChannelHint(
                "Войдите по Email ниже, а затем привяжите Telegram в разделе «Профиль».",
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
                "Войдите по Email ниже, а затем привяжите MAX в разделе «Профиль».",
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 mb-1.5">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </label>

          {tab === "register" && (
            <label className="block">
              <span className="block text-sm font-medium text-slate-700 mb-1.5">
                Как к вам обращаться
              </span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Иван Иванов"
                autoComplete="name"
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </label>
          )}

          <label className="block">
            <span className="block text-sm font-medium text-slate-700 mb-1.5">Пароль</span>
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
          </label>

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
