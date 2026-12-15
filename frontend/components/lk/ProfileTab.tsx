"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Gift,
  Loader2,
  Lock,
  Smartphone,
  Video,
} from "lucide-react";
import { updateMyProfile, type Application, type User } from "@/src/api/client";
import {
  CARD,
  EMERALD_PANEL,
  HEADING,
  PRIMARY_BTN,
  extractErrorMessage,
  formatRuPhone,
  isStandalonePwa,
  type NotifyChannel,
} from "./types";
import { ManagerAboutCard } from "./ManagerChatTab";
import { TermsCard } from "./CasesTab";
// ---- Tab 3: profile settings ----

// Preferred notification channel persisted locally (until a backend field
// exists). Kept as a small enum so the select stays strictly typed.
const NOTIFY_CHANNEL_KEY = "vernicredit_notify_channel";

export function ProfileSettingsTab({
  user,
  applications,
  onProfileUpdate,
  onError,
  onRequestNotifications,
  onInstallApp,
  canInstallApp,
  pushPermission,
  onActionComplete,
  autoFocusName = false,
}: {
  user: User;
  applications: Application[];
  onProfileUpdate: (updated: User) => void;
  onError: (message: string) => void;
  onRequestNotifications: () => Promise<void>;
  onInstallApp: () => Promise<void>;
  canInstallApp: boolean;
  pushPermission: NotificationPermission;
  onActionComplete: () => void;
  // When true the name field is focused and scrolled into view on mount.
  autoFocusName?: boolean;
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

  // ---- Email / phone verification (demo, persisted locally per user) ----
  // Verified flags and the currently open 4-digit code input are stored in
  // localStorage so the demo state survives reloads without a backend field.
  const verifyUserKey = `vernicredit_verify_${user.id}`;
  const [emailVerified, setEmailVerified] = useState<boolean>(false);
  const [phoneVerified, setPhoneVerified] = useState<boolean>(false);
  const [verifyOpen, setVerifyOpen] = useState<"" | "email" | "phone">("");
  const [verifyCode, setVerifyCode] = useState<string>("");

  // Only render the "install app" card when the page is NOT already a PWA.
  const [standalone, setStandalone] = useState<boolean>(false);

  // Focused name input, kept in a ref so the header shortcut can jump to it.
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!autoFocusName) return;
    const input = nameInputRef.current;
    if (!input) return;
    // Smooth scroll first, then focus without the browser's instant jump.
    input.scrollIntoView({ behavior: "smooth", block: "center" });
    input.focus({ preventScroll: true });
  }, [autoFocusName]);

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

  // Restore the locally persisted verification flags for the current user.
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(verifyUserKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { email?: boolean; phone?: boolean };
      setEmailVerified(parsed.email === true);
      setPhoneVerified(parsed.phone === true);
    } catch {
      // Corrupted storage entry: ignore and start from the unverified state.
    }
  }, [verifyUserKey]);

  // Toggle the compact verification input for the given channel.
  const openVerify = (target: "email" | "phone") => {
    setVerifyCode("");
    setVerifyOpen((prev) => (prev === target ? "" : target));
  };

  // Persist the verified flag for the given channel per user.
  const persistVerification = (target: "email" | "phone", value: boolean) => {
    if (target === "email") setEmailVerified(value);
    else setPhoneVerified(value);
    if (typeof window !== "undefined") {
      const next = {
        email: target === "email" ? value : emailVerified,
        phone: target === "phone" ? value : phoneVerified,
      };
      window.localStorage.setItem(verifyUserKey, JSON.stringify(next));
    }
  };

  // Demo confirmation: any 4 digits mark the channel as verified.
  const confirmCode = (target: "email" | "phone") => {
    if (verifyCode.length !== 4) return;
    persistVerification(target, true);
    setVerifyOpen("");
    setVerifyCode("");
  };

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
      onActionComplete();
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
    <div className="grid lg:grid-cols-3 gap-6 lg:gap-8 items-start pt-5 sm:pt-0">
      <div className="lg:col-span-2 space-y-6">
        {/* Editable profile card */}
        <div className={`${CARD} p-5 sm:p-7`}>
          <h3 className={`text-lg ${HEADING} mb-1`}>Личные данные</h3>
          <p className="text-slate-500 text-sm mb-5">
            Так к вам обращается менеджер, и на эти контакты приходят статусы по делу.
          </p>

          <div className="space-y-4">
            <label className="block">
              <span className="block text-sm font-medium text-slate-700 mb-1.5">ФИО</span>
              <input
                id="profile-fullname-input"
                ref={nameInputRef}
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Иванов Иван Иванович"
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </label>

            <div className="block">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-sm font-medium text-slate-700">Email</span>
                {emailVerified ? (
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">
                    Подтверждено ✓
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => openVerify("email")}
                    className="text-xs font-semibold text-[#1D4ED8] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg px-2.5 py-1"
                  >
                    Подтвердить
                  </button>
                )}
              </div>
              <input
                type="email"
                value={email}
                readOnly
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-500 text-sm cursor-not-allowed"
              />
              {!emailVerified && (
                <p className="text-xs text-slate-400 mt-1">
                  Обязательно на этапе подписания договора на сопровождение
                </p>
              )}
              {!emailVerified && verifyOpen === "email" && (
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="Код из 4 цифр"
                    className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                  <button
                    type="button"
                    onClick={() => confirmCode("email")}
                    disabled={verifyCode.length !== 4}
                    className="shrink-0 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm px-4 py-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    ОК
                  </button>
                </div>
              )}
            </div>

            <div className="block">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-sm font-medium text-slate-700">Телефон</span>
                {phone.replace(/\D/g, "").length >= 11 &&
                  (phoneVerified ? (
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">
                      Подтверждено ✓
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openVerify("phone")}
                      className="text-xs font-semibold text-[#1D4ED8] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg px-2.5 py-1"
                    >
                      Подтвердить
                    </button>
                  ))}
              </div>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(formatRuPhone(e.target.value))}
                onFocus={() => {
                  // Auto-prefill "+7 " the first time the empty field is focused.
                  if (!phone.trim()) setPhone("+7 ");
                }}
                placeholder="+7 (___) ___-__-__"
                inputMode="tel"
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
              {phone.replace(/\D/g, "").length >= 11 && !phoneVerified && (
                <p className="text-xs text-slate-400 mt-1">
                  Обязательно на этапе подписания договора на сопровождение
                </p>
              )}
              {!phoneVerified && verifyOpen === "phone" && (
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="Код из 4 цифр"
                    className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                  <button
                    type="button"
                    onClick={() => confirmCode("phone")}
                    disabled={verifyCode.length !== 4}
                    className="shrink-0 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm px-4 py-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    ОК
                  </button>
                </div>
              )}
            </div>

            <label className="block">
              <span className="block text-sm font-medium text-slate-700 mb-1.5">
                Предпочтительный канал уведомлений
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
              <span>Профиль сохранён</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || (!fullName.trim() && !phone.trim())}
            className={`${PRIMARY_BTN} w-full mt-5 inline-flex items-center justify-center gap-2`}
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Сохранить настройки
          </button>
        </div>


        {/* Install-to-homescreen card: hidden entirely inside a standalone PWA. */}
        {!standalone && (
          <div className={`${CARD} p-5 sm:p-7`}>
            <div className="flex items-center gap-2 mb-1">
              <Smartphone className="w-5 h-5 text-[#1D4ED8]" />
              <h3 className={`text-lg ${HEADING}`}>Установить приложение и создать ярлык</h3>
            </div>
            <p className="text-slate-500 text-sm mb-4">
              Добавьте кабинет на главный экран — как обычное приложение.
            </p>

            <ul className="space-y-2.5 mb-5">
              <li className="flex items-start gap-2 text-sm text-slate-700">
                <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                Мгновенные статусы по делу
              </li>
              <li className="flex items-start gap-2 text-sm text-slate-700">
                <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                Быстрый чат с юристом
              </li>
              <li className="flex items-start gap-2 text-sm text-slate-700">
                <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                Доступ к документам в 1 касание
              </li>
            </ul>

            {canInstallApp ? (
              <button
                type="button"
                onClick={onInstallApp}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold px-6 py-3 transition-colors"
              >
                <Download className="w-5 h-5" />
                Установить приложение
              </button>
            ) : (
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                <p className="text-xs text-slate-600 leading-relaxed flex items-start gap-2">
                  <Download className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>
                    На iPhone в Safari нажмите «Поделиться» → «На экран Домой». В Chrome на
                    Android — меню «⋮» → «Установить приложение».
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
              <h3 className={`text-lg ${HEADING}`}>Реферальная программа и видеоотзыв</h3>
            </div>
            <p className="text-slate-500 text-sm leading-relaxed">
              Откроется после успешного возврата средств по вашему кредиту: делитесь
              реферальной ссылкой с друзьями и получайте бонус за видеоотзыв.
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
export function ReferralUnlockedCard() {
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
        <h3 className={`text-lg ${HEADING}`}>Реферальная программа и видеоотзыв</h3>
      </div>
      <p className="text-slate-500 text-sm mb-4">
        Спасибо, что были с нами! Делитесь ссылкой и получайте бонусы.
      </p>

      <div className={`${EMERALD_PANEL} rounded-xl p-4 mb-4`}>
        <p className="text-xs font-medium text-emerald-800/80 mb-1">
          Приглашено друзей
        </p>
        <p className="text-2xl font-extrabold">0 друзей · 0 ₽ начислено</p>
      </div>

      <label className="block mb-4">
        <span className="block text-sm font-medium text-slate-700 mb-1.5">
          Ваша персональная ссылка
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
            {copied ? "Скопировано" : "Копировать"}
          </button>
        </div>
      </label>

      <button type="button" className={`${PRIMARY_BTN} w-full inline-flex items-center justify-center gap-2`}>
        <Video className="w-5 h-5" />
        Записать видеоотзыв по шаблону (ответы на 3 вопроса) и получить бонус
      </button>
    </div>
  );
}


// ---- Notifications side card ----

export function PwaCard({
  onRequestNotifications,
  pushPermission,
}: {
  onRequestNotifications: () => Promise<void>;
  pushPermission: NotificationPermission;
}) {
  const [requesting, setRequesting] = useState<boolean>(false);
  // Push requires a secure origin: HTTPS or localhost. Plain HTTP over an IP
  // silently blocks Notification.requestPermission, so we surface an honest note.
  const [isSecureOrigin, setIsSecureOrigin] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsSecureOrigin(
      window.location.protocol === "https:" || window.location.hostname === "localhost",
    );
  }, []);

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
        <h3 className={`text-lg ${HEADING}`}>Уведомления</h3>
      </div>
      <p className="text-slate-500 text-sm mb-4">
        Следите за делом прямо с экрана телефона.
      </p>

      {notificationsEnabled ? (
        <div className={`${EMERALD_PANEL} rounded-xl px-4 py-3 text-sm font-medium flex items-start gap-2`}>
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <span>Уведомления включены • Продублируем на Email</span>
        </div>
      ) : !isSecureOrigin ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-600 leading-relaxed">
          Push-уведомления на экран телефона включатся автоматически после перевода на защищённый
          домен HTTPS. Сейчас все статусы дублируются на ваш Email.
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
            Включить Push-уведомления
          </button>
          {notificationsBlocked && (
            <p className="text-xs text-slate-500 leading-relaxed mt-3">
              Уведомления заблокированы в настройках браузера. Разрешите их для Vernicredit —
              и мы продублируем каждое обновление на Email.
            </p>
          )}
        </>
      )}
    </div>
  );
}

