import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ShieldCheck,
  Clock,
  MessageSquareWarning,
  CheckCircle2,
  ArrowRight,
  Landmark,
  ArrowLeft,
} from "lucide-react";
import { CASES, getCaseBySlug } from "@/src/data/cases";

// Pre-render all known case pages at build time for SEO.
export function generateStaticParams() {
  return CASES.map((item) => ({ slug: item.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const item = getCaseBySlug(params.slug);
  if (!item) {
    return { title: "Кейс не найден — Vernicredit" };
  }
  const title = `${item.title} — возврат ${item.amountReturned} за ${item.days} | Vernicredit`;
  return {
    title,
    description: item.summary,
    alternates: { canonical: `/cases/${item.slug}` },
    openGraph: {
      title,
      description: item.summary,
      type: "article",
      url: `/cases/${item.slug}`,
    },
    keywords: [
      "возврат страховки",
      "353-ФЗ",
      item.bank,
      item.creditType,
      "возврат навязанных услуг",
    ],
  };
}

export default function CasePage({ params }: { params: { slug: string } }) {
  const item = getCaseBySlug(params.slug);
  if (!item) notFound();

  const receipt = item.receiptPreviewData;
  const related = CASES.filter((c) => c.slug !== item.slug);

  return (
    <div className="bg-[#F4F7FB] text-slate-900 min-h-screen font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-slate-200/60">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="bg-primary text-white p-1.5 rounded-lg">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">Vernicredit</span>
          </Link>
          <Link
            href="/#cases"
            className="flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Все кейсы
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Breadcrumbs */}
        <nav className="text-xs text-slate-500 mb-6 flex items-center gap-2">
          <Link href="/" className="hover:text-primary transition-colors">Главная</Link>
          <span>/</span>
          <Link href="/#cases" className="hover:text-primary transition-colors">Кейсы</Link>
          <span>/</span>
          <span className="text-slate-700">{item.bank}</span>
        </nav>

        <article className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 sm:p-10">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {item.bank}
            </span>
            <span className="text-xs font-semibold text-slate-500">• {item.creditType}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight mb-6">
            {item.title}
          </h1>

          <div className="grid grid-cols-2 gap-3 mb-8">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50/70 border border-blue-100 rounded-2xl p-4">
              <div className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
                Возвращено
              </div>
              <div className="text-primary font-extrabold text-3xl tracking-tight">
                {item.amountReturned}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Срок
              </div>
              <div className="text-slate-900 font-extrabold text-3xl tracking-tight">
                {item.days}
              </div>
            </div>
          </div>

          <p className="text-base text-slate-600 leading-relaxed mb-8">{item.summary}</p>

          <h2 className="font-bold text-xl text-slate-900 mb-4">История переписки и сроки</h2>
          <ol className="relative border-l border-slate-200 ml-2 mb-8 space-y-5">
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

          <div className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-2xl p-4 mb-8">
            <MessageSquareWarning className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-amber-800 mb-1">
                Почему важно не сдаваться после отказа
              </div>
              <p className="text-sm text-amber-800/90 leading-relaxed">{item.bankReplyNote}</p>
            </div>
          </div>

          <h2 className="font-bold text-xl text-slate-900 mb-3 flex items-center gap-2">
            <Landmark className="w-5 h-5 text-primary" />
            Банковское зачисление (обезличено)
          </h2>
          <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 shadow-lg">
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

          <div className="mt-8 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm sm:text-base font-semibold text-center sm:text-left">
              Проверьте свой кредит по 353-ФЗ — бесплатный аудит за 15 минут
            </p>
            <Link
              href="/#audit-widget"
              className="bg-white text-primary hover:bg-blue-50 font-bold px-6 py-3 rounded-xl shadow-md transition-all shrink-0"
            >
              Загрузить договор
            </Link>
          </div>
        </article>

        {/* Related cases */}
        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="text-xl font-extrabold text-slate-900 mb-6">Другие кейсы</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {related.map((c) => (
                <Link
                  key={c.slug}
                  href={`/cases/${c.slug}`}
                  className="group bg-white rounded-2xl p-6 border border-blue-100/60 shadow-sm hover:shadow-md transition-all"
                >
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      {c.bank}
                    </span>
                    <span className="bg-blue-50 text-primary text-xs font-extrabold px-3 py-1 rounded-full">
                      {c.amountReturned}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 mb-2 leading-snug">{c.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-3">{c.summary}</p>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary group-hover:gap-2 transition-all">
                    Подробнее <ArrowRight className="w-4 h-4" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200/60 py-10 mt-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="bg-primary text-white p-1.5 rounded-lg">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">Vernicredit</span>
          </div>
          <p className="text-xs text-slate-400 text-center leading-relaxed">
            © {new Date().getFullYear()} Vernicredit. Сервис предоставляет информационно-консультационные услуги в рамках ФЗ № 353.
          </p>
        </div>
      </footer>
    </div>
  );
}
