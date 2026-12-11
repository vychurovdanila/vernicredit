"use client";

import React, { useState } from "react";
import { Car, Wallet, CreditCard } from "lucide-react";

type CreditType = "auto" | "consumer" | "card";

const BANKS = ["Т-Банк", "Сбербанк", "ВТБ", "Альфа-Банк", "Газпромбанк", "Другой банк"];

export default function Calculator() {
  const [creditType, setCreditType] = useState<CreditType>("auto");
  const [amount, setAmount] = useState<number>(1200000);
  const [bank, setBank] = useState<string>("Т-Банк");

  const getRefundRange = () => {
    const isAuto = creditType === "auto";
    const minP = isAuto ? 8 : 6;
    const maxP = isAuto ? 18 : 16;
    return {
      min: Math.round(amount * (minP / 100)),
      max: Math.round(amount * (maxP / 100)),
      minPercent: minP,
      maxPercent: maxP
    };
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("ru-RU", {
      style: "currency",
      currency: "RUB",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const { min, max, minPercent, maxPercent } = getRefundRange();

  return (
    <div className="bg-white rounded-3xl shadow-[0_20px_50px_rgba(29,78,216,0.08)] border border-blue-100/80 p-6 sm:p-8">
      <div className="flex justify-center mb-6">
        <span className="bg-blue-50 text-primary text-xs font-semibold px-3 py-1 rounded-full">
          Онлайн-расчёт за 30 секунд
        </span>
      </div>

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
          <span className="text-sm font-medium text-slate-500">Сумма кредита</span>
          <span className="text-2xl font-bold text-slate-900">
            {amount.toLocaleString("ru-RU")} ₽
          </span>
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
          {[500000, 1200000, 2500000].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setAmount(val)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all shrink-0 ${
                amount === val ? "bg-blue-50 text-primary border-primary/30 font-medium" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              {val.toLocaleString("ru-RU")} ₽
            </button>
          ))}
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-500 mb-2">Выбор банка</label>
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

      <div className="bg-gradient-to-r from-blue-50 to-indigo-50/70 border border-blue-100 rounded-2xl p-4 mb-6">
        <div className="flex justify-between items-start mb-2">
          <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Вилка возврата</span>
          <span className="text-xs font-medium text-slate-500">{minPercent}%–{maxPercent}%</span>
        </div>
        <div className="text-primary font-extrabold text-2xl tracking-tight">
          {formatCurrency(min)} — {formatCurrency(max)}
        </div>
      </div>

      <a
        href={`/lk?type=${creditType}&amount=${amount}&bank=${bank}`}
        className="block w-full text-center bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl py-3.5 px-6 shadow-lg shadow-blue-600/20 transition-all duration-200"
      >
        Начать бесплатный аудит
      </a>

      <p className="text-center text-xs text-slate-500 mt-4">
        Бесплатный аудит • Постоплата 0 ₽ до зачисления денег на карту
      </p>
    </div>
  );
}

