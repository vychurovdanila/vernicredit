"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
} from "lucide-react";
import {
  getAdminApplicationMessages,
  sendAdminApplicationMessage,
  getApiErrorMessage,
  type ApplicationMessage,
} from "@/src/api/client";

// Shared design tokens kept local so the panel stays self-contained.
const CARD =
  "bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-[0_12px_36px_rgba(15,23,42,0.05)]";
const HEADING = "text-[rgb(6,25,69)] font-extrabold";

// Quick-reply templates a lawyer can insert with one click.
// Text is Russian (UI copy), kept in a plain array for easy editing.
const QUICK_TEMPLATES: string[] = [
  "Приняли договор в аудит, ответим в течение 15 минут.",
  "Загрузите, пожалуйста, страницу с индивидуальными условиями кредита.",
  "Аудит завершён! Подробный расчёт и план действий уже в разделе «Дела».",
];

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// A single chat bubble. Client messages align left (neutral), manager
// replies align right and are painted in the brand blue.
function ChatBubble({ message }: { message: ApplicationMessage }) {
  // channel "admin" marks a manager reply; anything else comes from the client.
  const isManager = message.channel === "admin";
  return (
    <div className={`flex ${isManager ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
          isManager
            ? "bg-[#1D4ED8] text-white rounded-br-md"
            : "bg-white text-slate-700 border border-slate-200/80 rounded-bl-md"
        }`}
      >
        {message.text}
        <div
          className={`mt-1 text-[11px] ${
            isManager ? "text-blue-100" : "text-slate-400"
          }`}
        >
          {formatDateTime(message.created_at)}
        </div>
      </div>
    </div>
  );
}

export function AdminChatPanel({
  applicationId,
}: {
  applicationId: number;
}) {
  const [messages, setMessages] = useState<ApplicationMessage[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [text, setText] = useState<string>("");
  const [sending, setSending] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const scrollRef = useRef<HTMLDivElement>(null);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await getAdminApplicationMessages(applicationId);
      setMessages(Array.isArray(list) ? list : []);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Не удалось загрузить историю переписки."));
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  // Keep the thread scrolled to the newest message.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, loading]);

  const handleSend = async () => {
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    setError("");
    try {
      const created = await sendAdminApplicationMessage(applicationId, value);
      setMessages((prev) => [...prev, created]);
      setText("");
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Не удалось отправить сообщение."));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={`${CARD} overflow-hidden flex flex-col`}>
      <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#1D4ED8]" />
          <h2 className={`text-lg ${HEADING}`}>Чат с клиентом</h2>
        </div>
        <span className="text-xs text-slate-400">Заявка №{applicationId}</span>
      </div>

      {/* Message thread */}
      <div
        ref={scrollRef}
        className="bg-[#F4F7FB] px-4 py-4 space-y-3 overflow-y-auto"
        style={{ minHeight: 280, maxHeight: 420 }}
      >
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-[#1D4ED8]" />
          </div>
        ) : messages.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-16">
            Переписка пока пуста. Напишите клиенту первым.
          </p>
        ) : (
          messages.map((message) => (
            <ChatBubble key={message.id} message={message} />
          ))
        )}
      </div>

      {/* Composer */}
      <div className="border-t border-slate-200/80 px-4 py-4 space-y-3">
        {error && (
          <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-2.5 text-sm">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Quick-reply templates: one click fills the composer. */}
        <div className="flex flex-wrap gap-2">
          {QUICK_TEMPLATES.map((template) => (
            <button
              key={template}
              type="button"
              onClick={() => setText(template)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[rgb(6,25,69)] bg-emerald-50/85 border border-emerald-200 rounded-full px-3 py-1.5 hover:bg-emerald-100 transition-colors text-left"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              {template}
            </button>
          ))}
        </div>

        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // Ctrl+Enter sends without a mouse.
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void handleSend();
              }
            }}
            rows={2}
            placeholder="Ответ клиенту от юриста…"
            className="flex-1 resize-none bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={sending || text.trim().length === 0}
            title="Отправить"
            aria-label="Отправить сообщение"
            className="shrink-0 w-11 h-11 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center transition-colors hover:bg-[#1E40AF] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {sending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default AdminChatPanel;

