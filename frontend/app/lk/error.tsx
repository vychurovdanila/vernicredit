"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

// Error boundary for the /lk segment. Catches any client-side exception thrown
// while rendering the personal cabinet so the user sees a branded recovery
// screen instead of a blank page.
export default function LkError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="bg-[#F4F7FB] min-h-screen flex items-center justify-center px-4 sm:px-6 py-16">
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-[0_12px_36px_rgba(15,23,42,0.05)] w-full max-w-lg p-6 sm:p-10 text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-50 flex items-center justify-center mb-5">
          <AlertTriangle className="w-7 h-7 text-rose-500" />
        </div>

        <h1 className="text-xl sm:text-2xl font-extrabold text-[rgb(6,25,69)] mb-2">
          Не удалось открыть личный кабинет
        </h1>

        <p className="text-slate-500 text-sm leading-relaxed mb-6">
          Произошла непредвиденная ошибка при загрузке данных. Попробуйте
          перезагрузить кабинет — если проблема сохранится, напишите менеджеру.
        </p>

        {typeof error?.message === "string" && error.message && (
          <div className="text-left bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-xs sm:text-sm mb-6 break-words">
            {error.message}
          </div>
        )}

        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center justify-center gap-2 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold rounded-xl px-6 py-3 transition-all duration-200 w-full sm:w-auto"
        >
          <RotateCcw className="w-4 h-4" />
          Перезагрузить кабинет
        </button>
      </div>
    </div>
  );
}
