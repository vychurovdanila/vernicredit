"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Loader2,
  Mic,
  Paperclip,
  Phone,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  getApplicationMessages,
  requestCallback,
  sendApplicationMessage,
  updateMyProfile,
  type Application,
  type ApplicationDocument,
  type ApplicationMessage,
  type User,
} from "@/src/api/client";
import { CARD, EMERALD_PANEL, HEADING, extractErrorMessage } from "./types";

export function ManagerChatTab({
  user,
  applications,
  headerHidden,
  onProfileUpdate,
  onUpload,
  onActionComplete,
}: {
  user: User;
  applications: Application[];
  // Mirrors the top bar visibility: when true the chat header docks to top-0.
  headerHidden: boolean;
  onProfileUpdate: (updated: User) => void;
  onUpload: (applicationId: number, file: File) => Promise<ApplicationDocument>;
  onActionComplete: () => void;
}) {
  const activeApp = applications[0];

  const [messages, setMessages] = useState<ApplicationMessage[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [text, setText] = useState<string>("");
  const [sending, setSending] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string>("");

  const displayName = typeof user.full_name === "string" ? user.full_name.trim() : "";
  const [nameDraft, setNameDraft] = useState<string>("");
  const [savingName, setSavingName] = useState<boolean>(false);
  const [nameCardDismissed, setNameCardDismissed] = useState<boolean>(false);

  const docInputRef = useRef<HTMLInputElement>(null);
  const voiceInputRef = useRef<HTMLInputElement>(null);
  const [attaching, setAttaching] = useState<boolean>(false);
  const [showCallback, setShowCallback] = useState<boolean>(false);
  const [phoneDraft, setPhoneDraft] = useState<string>(
    typeof user.phone === "string" ? user.phone : "",
  );
  const [callbackSending, setCallbackSending] = useState<boolean>(false);
  const [callbackDone, setCallbackDone] = useState<boolean>(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Grow the composer with the content: reset to auto so a shrink is also
  // handled, then clamp the height to ~7 lines (112px).
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [text]);

  useEffect(() => {
    if (!activeApp) {
      setMessages([]);
      return;
    }
    let alive = true;
    setLoading(true);
    getApplicationMessages(activeApp.id)
      .then((list) => {
        if (alive) setMessages(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (alive) setMessages([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activeApp]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, loading]);

  const saveName = async () => {
    const value = nameDraft.trim();
    if (!value) return;
    setSavingName(true);
    setLocalError("");
    try {
      const updated = await updateMyProfile({ full_name: value });
      onProfileUpdate(updated);
      setNameCardDismissed(true);
      onActionComplete();
    } catch (err: unknown) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setSavingName(false);
    }
  };

  const handleSend = async () => {
    const value = text.trim();
    if (!value || sending) return;
    if (!activeApp) {
      setLocalError("Сначала создайте заявку — тогда менеджер подключится к чату.");
      return;
    }
    setSending(true);
    setLocalError("");
    try {
      const created = await sendApplicationMessage(activeApp.id, value);
      setText("");
      // Collapse the composer back to a single line after a successful send.
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
      if (created && typeof created === "object") {
        setMessages((prev) => [...prev, created]);
      } else {
        const list = await getApplicationMessages(activeApp.id);
        setMessages(Array.isArray(list) ? list : []);
      }
      onActionComplete();
    } catch (err: unknown) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const handleAttach = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!activeApp) {
      setLocalError("Сначала создайте заявку, чтобы прикрепить страницы договора.");
      return;
    }
    setAttaching(true);
    setLocalError("");
    try {
      await onUpload(activeApp.id, file);
      const systemMessage = await sendApplicationMessage(
        activeApp.id,
        `Прикрепил файл: ${file.name}`,
      );
      if (systemMessage && typeof systemMessage === "object") {
        setMessages((prev) => [...prev, systemMessage]);
      }
      onActionComplete();
    } catch (err: unknown) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setAttaching(false);
      if (docInputRef.current) docInputRef.current.value = "";
    }
  };

  const handleVoice = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!activeApp) {
      setLocalError("Сначала создайте заявку, чтобы записать голосовое.");
      return;
    }
    setAttaching(true);
    setLocalError("");
    try {
      await onUpload(activeApp.id, file);
      const systemMessage = await sendApplicationMessage(
        activeApp.id,
        "Отправил голосовое сообщение",
      );
      if (systemMessage && typeof systemMessage === "object") {
        setMessages((prev) => [...prev, systemMessage]);
      }
      onActionComplete();
    } catch (err: unknown) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setAttaching(false);
      if (voiceInputRef.current) voiceInputRef.current.value = "";
    }
  };

  const submitCallback = async () => {
    const value = phoneDraft.trim();
    if (!value || !activeApp) return;
    setCallbackSending(true);
    setLocalError("");
    try {
      const created = await requestCallback(activeApp.id, value);
      if (created && typeof created === "object") {
        setMessages((prev) => [...prev, created]);
      }
      setCallbackDone(true);
      setShowCallback(false);
      onProfileUpdate({ ...user, phone: value });
      onActionComplete();
    } catch (err: unknown) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setCallbackSending(false);
    }
  };

  return (
    <div className="lg:max-w-3xl lg:mx-auto">
      {/* Mobile: a fixed flex shell pinned strictly between the top bar
          (top-16 / top-0 while scrolling) and the bottom navigation, so no
          white gap can appear above Alina and she never scrolls off-screen.
          Desktop: a static card of a fixed height. */}
      <div
        className={`fixed inset-x-0 ${
          headerHidden ? "top-0" : "top-16"
        } bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 lg:static lg:h-[76vh] flex flex-col bg-[#F4F7FB] transition-[top] duration-300 lg:overflow-hidden lg:rounded-3xl lg:border lg:border-slate-200/80`}
      >
        {/* Non-scrolling chat header: avatar + name on the left, callback phone
            action on the right — always pinned to the top of the shell. */}
        <div
          className="shrink-0 bg-white border-b border-slate-200/80 px-4 py-3 flex items-center gap-3"
        >
          <span className="relative shrink-0">
            <span className="w-11 h-11 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center font-bold">
              А
            </span>
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
          </span>
          <div className="min-w-0">
            <p className={`text-base ${HEADING}`}>Алина</p>
            <p className="text-xs text-slate-500 truncate">
              юрист-координатор · на связи
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCallback((v) => !v)}
            title="Заказать звонок"
            aria-label="Заказать звонок"
            className={`ml-auto shrink-0 w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
              showCallback
                ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                : "border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Phone className="w-5 h-5" />
          </button>
        </div>

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-4 sm:px-5 py-5 space-y-4 bg-[#F4F7FB]"
        >
          <ChatBubble side="manager">
            Здравствуйте! Меня зовут Алина, я ваш юрист-координатор Vernicredit.
            Чтобы точно рассчитать возврат, прикрепите, пожалуйста, страницы договора,
            напишите детали вашей ситуации словами или запишите голосовое сообщение —
            разберёмся вместе.
          </ChatBubble>

          {!displayName && !nameCardDismissed && (
            <div className="rounded-2xl border border-[#1D4ED8]/25 bg-white p-4 shadow-sm">
              <p className="font-semibold text-[rgb(6,25,69)] mb-1">
                Как к вам обращаться?
              </p>
              <p className="text-xs text-slate-500 mb-3">
                Укажите имя — так к вам будет обращаться менеджер, и оно появится в
                разделе «Профиль».
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Например, Иван"
                  className="flex-1 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={saveName}
                    disabled={!nameDraft.trim() || savingName}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold px-4 py-2.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {savingName ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    Сохранить
                  </button>
                  <button
                    type="button"
                    onClick={() => setNameCardDismissed(true)}
                    className="rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold px-4 py-2.5 hover:bg-slate-50 transition-colors"
                  >
                    Позже
                  </button>
                </div>
              </div>
            </div>
          )}

          {loading && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" /> Загружаем историю…
            </div>
          )}

          {messages.map((m) => {
            const isUser = m.sender_id === user.id;
            return (
              <ChatBubble key={m.id} side={isUser ? "user" : "manager"}>
                {m.text}
              </ChatBubble>
            );
          })}

          {callbackDone && (
            <ChatBubble side="manager">
              Спасибо! Заявка на звонок принята — Алина перезвонит вам в ближайшее
              рабочее время.
            </ChatBubble>
          )}
        </div>

        {showCallback && (
          <div className="border-t border-slate-200/80 px-4 sm:px-5 py-3 bg-white">
            <p className="text-xs text-slate-500 mb-2">
              Оставьте номер — юрист перезвонит и бесплатно проведёт аудит договора.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="tel"
                value={phoneDraft}
                onChange={(e) => setPhoneDraft(e.target.value)}
                placeholder="+7 (__) ___ __-__"
                className="flex-1 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={submitCallback}
                  disabled={phoneDraft.trim().length < 3 || callbackSending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold px-4 py-2.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {callbackSending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Phone className="w-4 h-4" />
                  )}
                  Жду звонка
                </button>
                <button
                  type="button"
                  onClick={() => setShowCallback(false)}
                  className="rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold px-3 py-2.5 hover:bg-slate-50 transition-colors"
                >
                  Отмена
                </button>
              </div>
            </div>
          </div>
        )}

        {localError && (
          <div className="border-t border-amber-200 bg-amber-50 px-4 sm:px-5 py-2.5 flex items-start gap-2 text-sm text-amber-900">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{localError}</span>
          </div>
        )}

        {/* Telegram-style single capsule composer: text field on the left, and
            a dynamic action cluster on the right that swaps attachment/mic for
            a send button as soon as the user starts typing. The outer wrapper
            stays transparent so the message list flows under the pill. */}
        <div className="bg-transparent px-3 pb-2.5 pt-1 shrink-0">
          <div className="rounded-3xl bg-white border border-slate-200/90 shadow-[0_6px_24px_rgba(15,23,42,0.08)] px-3.5 py-1.5 flex items-center gap-2">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              rows={1}
              placeholder="Сообщение"
              className="flex-1 resize-none bg-transparent border-0 py-2 focus:outline-none text-base text-slate-900 max-h-[112px] self-center"
            />

            {!text.trim() ? (
              <div className="shrink-0 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => docInputRef.current?.click()}
                  disabled={attaching}
                  title="Прикрепить фото/PDF договора"
                  aria-label="Прикрепить файл"
                  className="w-9 h-9 rounded-full text-slate-500 hover:bg-slate-200/70 flex items-center justify-center transition-colors disabled:opacity-50"
                >
                  {attaching ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Paperclip className="w-5 h-5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => voiceInputRef.current?.click()}
                  disabled={attaching}
                  title="Записать голосовое"
                  aria-label="Записать голосовое"
                  className="w-9 h-9 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white flex items-center justify-center shrink-0 transition-colors disabled:opacity-50"
                >
                  <Mic className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={sending}
                title="Отправить"
                aria-label="Отправить сообщение"
                className="shrink-0 w-9 h-9 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center transition-colors hover:bg-[#1E40AF] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </button>
            )}

            <input
              ref={docInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => handleAttach(e.target.files)}
            />
            <input
              ref={voiceInputRef}
              type="file"
              accept="audio/*"
              capture
              className="hidden"
              onChange={(e) => handleVoice(e.target.files)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ChatBubble({
  side,
  children,
}: {
  side: "manager" | "user";
  children: React.ReactNode;
}) {
  const isUser = side === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
            ? "bg-[#1D4ED8] text-white rounded-br-md"
            : "bg-white text-slate-700 border border-slate-200/80 rounded-bl-md"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export function ManagerAboutCard() {
  return (
    <div className={`${CARD} p-5 sm:p-6`}>
      <div className={`${EMERALD_PANEL} rounded-xl p-4 mb-5`}>
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-sm leading-relaxed">
            Ваш персональный менеджер на связи и ведёт дело от аудита до выплаты.
          </p>
        </div>
      </div>

      <h3 className={`text-lg ${HEADING} mb-1`}>Ваш юрист-координатор</h3>
      <p className="text-sm text-slate-500 mb-5">
        Все документы, расчёты и вопросы доступны прямо здесь и дублируются на вашу
        почту.
      </p>

      <ul className="space-y-3 text-sm text-slate-700">
        <li className="flex items-start gap-3">
          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>Ответ на сообщение в течение 15 минут в рабочее время</span>
        </li>
        <li className="flex items-start gap-3">
          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>Аудит договора и стратегия возврата — бесплатно</span>
        </li>
        <li className="flex items-start gap-3">
          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>Связь в кабинете, по Email, в Telegram и MAX</span>
        </li>
      </ul>
    </div>
  );
}
