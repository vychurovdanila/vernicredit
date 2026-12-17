"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  X,
  Clock,
  MessageSquareWarning,
  CheckCircle2,
  ArrowRight,
  Landmark,
  ShieldCheck,
} from "lucide-react";
import type { CaseItem } from "@/src/data/cases";
import BankLogo from "@/components/BankLogo";

type CaseModalProps = {
  // Case record to display. When null the modal is closed.
  item: CaseItem | null;
  // Callback used to close the modal.
  onClose: () => void;
};

// Human readable labels for the bank reply statuses.
const STATUS_LABELS: Record<string, string> = {
  rejected: "Шаблонный отказ",
  approved: "Согласовано",
  appealed: "Апелляция",
};

// Modal with the full case story, the reply notes and a proof-of-transfer card.
export default function CaseModal({ item, onClose }: CaseModalProps) {
  // Lock background scroll and allow closing with the Escape key while open.
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [item, onClose]);

  if (!item) return null;

  const receipt = item.receiptPreviewData;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start sm:items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl my-4 sm:my-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-6 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <BankLogo bank={item.bank} className="w-4 h-4" />
                {item.bank}
              </span>
              <span className="text-xs font-semibold text-slate-500">• {item.creditType}</span>
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
              {item.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="shrink-0 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 max-h-[70vh] overflow-y-auto">
          {/* Result summary */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50/70 border border-blue-100 rounded-2xl p-4">
              <div className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
                Возвращено
              </div>
              <div className="text-primary font-extrabold text-2xl tracking-tight">
                {item.amountReturned}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Срок
              </div>
              <div className="text-slate-900 font-extrabold text-2xl tracking-tight">
                {item.days}
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed mb-6">{item.summary}</p>

          {/* Timeline of the procedure */}
          <h4 className="font-bold text-slate-900 mb-4">История переписки и сроки</h4>
          <ol className="relative border-l border-slate-200 ml-2 mb-6 space-y-5">
            {item.storySteps.map((step, idx) => (
              <li key={idx} className="ml-5 relative">
                <span className="absolute -left-[1.65rem] top-1 w-3 h-3 rounded-full bg-primary ring-4 ring-blue-50" />
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-sm font-bold text-slate-900">{step.label}</span>
                  {step.date && (
                    <span className="text-xs font-semibold text-primary bg-blue-50 px-2 py-0.5 rounded-full">
                      {step.date}
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{step.text}</p>
              </li>
            ))}
          </ol>

          {/* Bank reply note */}
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-2xl p-4 mb-6">
            <MessageSquareWarning className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-amber-800 mb-1">
                {STATUS_LABELS.rejected} банка
              </div>
              <p className="text-sm text-amber-800/90 leading-relaxed">{item.bankReplyNote}</p>
            </div>
          </div>

          {/* Anonymised proof-of-transfer card */}
          <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
            <Landmark className="w-4 h-4 text-primary" />
            Банковское зачисление (обезличено)
          </h4>
          <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-bold">{receipt.bankName}</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Исполнено
              </span>
            </div>
            <div className="text-3xl font-extrabold tracking-tight mb-4">
              +{receipt.amount.toLocaleString("ru-RU")} ₽
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-slate-400">Операция</dt>
                <dd className="font-medium text-slate-100">{receipt.operation}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-400">Счёт зачисления</dt>
                <dd className="font-medium text-slate-100">{receipt.accountMasked}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-400">Референс</dt>
                <dd className="font-medium text-slate-100">{receipt.referenceMasked}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-400">Дата</dt>
                <dd className="font-medium text-slate-100">{receipt.postedAt}</dd>
              </div>
            </dl>
          </div>

          <p className="flex items-center gap-2 text-xs text-slate-500 mt-4">
            <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" />
            Персональные данные клиента скрыты в соответствии с 152-ФЗ
          </p>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
          <Link
            href={`/cases/${item.slug}`}
            className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl py-3 px-6 shadow-lg shadow-blue-600/20 transition-all"
          >
            Открыть полную страницу кейса
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="sm:flex-none bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl py-3 px-6 transition-all"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
}

