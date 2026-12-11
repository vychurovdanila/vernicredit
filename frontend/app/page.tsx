"use client";

import Calculator from "@/components/Calculator";
import CaseModal from "@/components/CaseModal";
import { CASES } from "@/src/data/cases";
import type { CaseItem } from "@/src/data/cases";
import { useCallback, useState } from "react";
import {
  ShieldCheck,
  HeartPulse,
  MapPinned,
  FileLock2,
  Archive,
  ChevronDown,
  ArrowRight,
  Repeat,
  FileWarning,
  Gavel,
  Landmark,
  Clock,
} from "lucide-react";
import Link from "next/link";

const REFUND_CATEGORIES = [
  {
    icon: HeartPulse,
    title: "Страхование жизни и здоровья",
    text: "Возврат полной стоимости в период охлаждения (30 дней) или пропорционально остатку срока при досрочном погашении.",
  },
  {
    icon: MapPinned,
    title: "Карты помощи на дорогах",
    text: "Техпомощь, эвакуация, юридические сертификаты автосалонов — возвращаются без влияния на ставку по кредиту.",
  },
  {
    icon: FileLock2,
    title: "Независимые гарантии и опции",
    text: "Скрытые комиссии за снижение ставки, СМС-пакеты и навязанные сервисные контракты.",
  },
  {
    icon: Archive,
    title: "Закрытые кредиты (до 3 лет)",
    text: "Проверяем архивные договоры по автокредитам и потребительским кредитам, даже если вы давно всё выплатили.",
  },
];

const FAQ_ITEMS = [
  {
    q: "Законно ли возвращать страховку?",
    a: "Да, в соответствии с Федеральным законом № 353-ФЗ «О потребительском кредите» вы имеете полное право отказаться от большинства страховок в течение «периода охлаждения» или пропорционально вернуть часть премии при досрочном погашении кредита.",
  },
  {
    q: "Повысит ли банк процентную ставку?",
    a: "Отключение навязанных допуслуг (карты помощи на дорогах, сертификаты) по 353-ФЗ не влияет на ставку. Если страховка прописана в договоре как условие скидки, наш бесплатный аудит заранее покажет расчёт выгоды до подачи заявления.",
  },
  {
    q: "Сколько стоят ваши услуги?",
    a: "Мы работаем по системе постоплаты. Бесплатный аудит и генерация документов — 0 ₽. Наша комиссия выплачивается только в случае успешного возврата средств на вашу карту.",
  },
  {
    q: "Нужно ли идти в суд?",
    a: "Более 90% дел успешно решаются на досудебной стадии благодаря профессионально подготовленным претензиям в банк или страховую компанию через наш сервис.",
  },
];

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  // Incremented when the blue banner asks the widget to open the photo tab.
  const [photoSignal, setPhotoSignal] = useState<number>(0);
  // Currently opened case for the modal (null keeps the modal closed).
  const [activeCase, setActiveCase] = useState<CaseItem | null>(null);

  // Scrolls to the audit widget and switches it to the photo tab.
  const openPhotoAudit = useCallback(() => {
    document.getElementById("audit-widget")?.scrollIntoView({ behavior: "smooth", block: "center" });
    setPhotoSignal((n) => n + 1);
  }, []);

  return (
    <div className="bg-[#F4F7FB] text-slate-900 min-h-screen font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-slate-200/60 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary text-white p-1.5 rounded-lg">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">Vernicredit</span>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <a href="#how-it-works" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Как это работает</a>
            <a href="#cases" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Кейсы</a>
            <a href="#faq" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Вопросы</a>
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/lk" className="bg-primary/5 hover:bg-primary/10 text-primary text-sm font-semibold px-5 py-2.5 rounded-full border border-primary/10 transition-all">
              Личный кабинет
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-7 space-y-8">
            <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-full px-4 py-1.5 text-xs font-semibold text-primary">
              <ShieldCheck className="w-3.5 h-3.5" />
              353-ФЗ • Действующие и закрытые кредиты до 3 лет
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
              Верните до 450 000 ₽ за навязанные страховки и допуслуги по кредиту
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed max-w-2xl">
              Узнайте предварительную сумму за 30 секунд. Подробный аудит договора и план возврата подготовим за 15 минут — оплата комиссии только после зачисления денег на карту.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-slate-100 shadow-sm rounded-2xl p-5">
                <div className="text-primary font-bold text-lg mb-1">Работаем по 353-ФЗ</div>
                <div className="text-sm text-slate-600 leading-relaxed">Официальное досудебное взыскание услуг</div>
              </div>
              <div className="bg-white border border-slate-100 shadow-sm rounded-2xl p-5">
                <div className="text-primary font-bold text-lg mb-1">Контроль каждого шага</div>
                <div className="text-sm text-slate-600 leading-relaxed">Вы сами управляете процессом отправки писем</div>
              </div>
              <div className="bg-white border border-slate-100 shadow-sm rounded-2xl p-5">
                <div className="text-primary font-bold text-lg mb-1">Постоплата 0 ₽</div>
                <div className="text-sm text-slate-600 leading-relaxed">Комиссия только за результат</div>
              </div>
            </div>

            {/* Compact social proof plate to balance the column height with the audit card */}
            <div className="flex items-center gap-2.5 bg-blue-50/60 border border-blue-100 rounded-2xl px-4 py-3 text-sm text-slate-700">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
              <span className="font-medium">Средний возврат клиентов — 164 000 ₽ • Срок от 10 дней</span>
            </div>
          </div>

          <div className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-none">
            <Calculator photoSignal={photoSignal} />
          </div>
        </div>
      </section>

      {/* Refund Categories Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Какие переплаты мы возвращаем
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {REFUND_CATEGORIES.map(({ icon: Icon, title, text }, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all"
            >
              <div className="bg-blue-50 text-primary w-10 h-10 rounded-xl flex items-center justify-center mb-4">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">{title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>


      {/* Steps Section */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 border-t border-slate-200/50">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Сделаем всё по шагам
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Процесс полностью прозрачен, автоматизирован и разработан ведущими юристами
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { step: "01", title: "Экспресс-аудит на сайте", text: "Укажите параметры кредита или загрузите фото договора, чтобы сразу оценить потенциал возврата." },
            { step: "02", title: "Анализ договора и чат с менеджером", text: "Перейдите в Личный кабинет или Telegram: загрузите страницы договора, а эксперт проверит условия и даст точный расчёт." },
            { step: "03", title: "Пошаговые письма и стратегия", text: "Получите готовый порядок действий и юридически грамотные обращения под каждый ответ банка или страховой." },
            { step: "04", title: "Законное решение и деньги на карте", text: "Доводим переписку до официального решения, после чего банк переводит средства на ваши реквизиты." }
          ].map((item, idx) => (
            <div key={idx} className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
              <div>
                <span className="text-sm font-extrabold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-xl">{item.step}</span>
                <h3 className="text-lg font-bold text-slate-900 mt-6 mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Persistence Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Почему 70% людей сдаются — а наши клиенты получают деньги
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              Банки намеренно присылают шаблонные отказы на первые обращения. Расчёт простой: человек получит отписку, опустит руки и больше не вернётся. Именно на этом этапе сдаётся большинство заёмщиков — и теряет деньги, которые мог вернуть.
            </p>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              Главное — <span className="font-semibold text-slate-900">настойчивость</span>, знание 353-ФЗ и юридически грамотные досудебные претензии, апелляции и жалобы финансовому уполномоченному. Шаблонный отказ — это не конец, а лишь первый этап переписки.
            </p>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              Мы берём на себя всю логику переписки на каждом этапе: от первой претензии до повторных обращений, апелляций и жалоб в вышестоящие инстанции. Вам не нужно разбираться в юридических тонкостях — мы доводим дело до зачисления денег.
            </p>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { icon: FileWarning, title: "Шаблонный отказ", text: "Банк рассчитывает, что после отписки вы сдадитесь. Это только начало." },
              { icon: Repeat, title: "Повторное обращение", text: "Готовим апелляцию с правовым обоснованием и расчётом суммы." },
              { icon: Gavel, title: "Досудебная претензия", text: "Юридически грамотные требования по 353-ФЗ, которые нельзя проигнорировать." },
              { icon: Landmark, title: "Жалоба финуполномоченному", text: "Подключаем финансового уполномоченного, когда банк упорствует." },
            ].map(({ icon: Icon, title, text }, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all">
                <div className="bg-blue-50 text-primary w-10 h-10 rounded-xl flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 mb-1.5 text-sm">{title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Blue Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white rounded-3xl p-8 sm:p-12 shadow-xl shadow-blue-600/10 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="space-y-4 max-w-2xl text-center lg:text-left">
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Получите подробный аудит вашего кредита за 15 мин</h3>
            <p className="text-blue-100 text-sm sm:text-base leading-relaxed">Загрузите страницы договора, и наши специалисты рассчитают реальную сумму возврата и составят пошаговый план действий.</p>
          </div>
          <button
            type="button"
            onClick={openPhotoAudit}
            className="bg-white text-primary hover:bg-blue-50 font-bold px-8 py-4 rounded-xl shadow-md transition-all shrink-0"
          >
            Загрузить договор
          </button>
        </div>
      </section>

      {/* Cases Section */}
      <section id="cases" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Реальные возвраты клиентов
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Реальные результаты работы нашей системы за последний месяц
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {CASES.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => setActiveCase(item)}
              className="text-left bg-white rounded-3xl p-6 border border-blue-100/60 shadow-sm hover:shadow-md transition-all flex flex-col"
            >
              <div className="flex justify-between items-start mb-6">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">{item.bank}</span>
                <span className="bg-blue-50 text-primary text-xs font-extrabold px-3 py-1 rounded-full">{item.amountReturned}</span>
              </div>
              <p className="text-slate-600 text-sm mb-4 leading-relaxed">{item.summary}</p>
              <div className="mt-auto flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Срок возврата: {item.days}
                </span>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary group-hover:gap-2 transition-all">
                  История <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Case modal */}
      <CaseModal item={activeCase} onClose={() => setActiveCase(null)} />

      {/* FAQ Section */}
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Частые вопросы
          </h2>
        </div>

        <div className="space-y-4">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 text-left p-6"
                >
                  <h4 className="font-bold text-base text-slate-900">{item.q}</h4>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 text-primary transition-transform duration-200 ${
                      isOpen ? "rotate-180" : "rotate-0"
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="text-sm text-slate-600 leading-relaxed px-6 pb-6">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200/60 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="bg-primary text-white p-1.5 rounded-lg">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">Vernicredit</span>
          </div>
          <p className="text-xs text-slate-400 text-center max-w-md leading-relaxed md:text-left">
            © {new Date().getFullYear()} Vernicredit. Все права защищены. Сервис предоставляет информационно-консультационные услуги в рамках ФЗ № 353.
          </p>
          <div className="flex flex-wrap justify-center gap-6 text-xs text-slate-500 font-medium">
            <Link href="/lk" className="hover:text-primary transition-colors">Личный кабинет</Link>
            <a href="#" className="hover:text-primary transition-colors">Публичная оферта</a>
            <a href="#" className="hover:text-primary transition-colors">Политика обработки ПД (152-ФЗ)</a>
          </div>
        </div>
      </footer>
    </div>
  );
}


