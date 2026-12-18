"use client";

import Calculator from "@/components/Calculator";
import CaseModal from "@/components/CaseModal";
import BankLogo from "@/components/BankLogo";
import { CASES } from "@/src/data/cases";
import type { CaseItem } from "@/src/data/cases";
import { useCallback, useEffect, useRef, useState } from "react";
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
  AlertCircle,
  Scale,
  X,
  Loader2,
  Calculator as CalculatorIcon,
  FileSearch,
  BadgeCheck,
  Compass,
  Coins,
  Ban,
  RefreshCw,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getToken, getMe, clearToken } from "@/src/api/client";

// Static hero headline typed from its very first character by the typewriter.
// The "до 18%" fragment (character range [8, 14)) is rendered with emphasis.
const BASE_HEADING = "Верните до 18% от суммы кредита за навязанные страховки";
const HEADING_MID_START = 8;
const HEADING_MID_END = 14;

// Rotating payout ticker items shown on the hero teaser card.
const PAYOUT_TICKER = [
  "Т-Банк • Автокредит — возвращено 184 000 ₽ за 12 дней",
  "Сбербанк • Потребкредит — возвращено 96 500 ₽ за 9 дней",
  "ВТБ • Автокредит — возвращено 240 000 ₽ за 14 дней",
];

// Footer navigation anchors reused on both desktop and mobile layouts.
const FOOTER_NAV = [
  { label: "Калькулятор и аудит", href: "/#audit-widget" },
  { label: "Этапы работы", href: "/#how-it-works" },
  { label: "Реальные кейсы", href: "/#cases" },
  { label: "Вопросы и ответы", href: "/#faq" },
  { label: "Личный кабинет", href: "/lk" },
];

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
  {
    q: "Можно ли вернуть деньги, если я проходил процедуру банкротства или были просрочки?",
    a: "Да. Процедура банкротства (127-ФЗ) списывает задолженность перед банком, но не отменяет факт незаконного навязывания платных услуг в прошлом. Наши юристы-практики успешно возвращают такие переплаты в пределах 3-летнего срока исковой давности.",
  },
  {
    q: "В чём разница между возвратом в первые 30 дней и по закрытому кредиту?",
    a: "В течение 30 календарных дней с даты оформления действует «период охлаждения» (353-ФЗ) — можно вернуть до 100% стоимости страховки и допуслуг. Если кредит закрыт досрочно или прошло больше 30 дней (но не более 3 лет после закрытия), возвращается часть суммы за неиспользованный срок или полная стоимость навязанных сертификатов.",
  },
  {
    q: "Возвращаете ли вы карты помощи на дорогах и сертификаты из автосалона?",
    a: "Да. Автосалоны и банки часто включают в тело кредита карты техпомощи, независимые гарантии и юридические сертификаты на 100–300 тыс. ₽. Они возвращаются в досудебном порядке без повышения процентной ставки по кредиту.",
  },
  {
    q: "Безопасно ли загружать кредитный договор и личные данные на сайт?",
    a: "Да. Передача файлов идёт по защищённому протоколу TLS, персональные данные обрабатываются строго по 152-ФЗ и не передаются третьим лицам. Для первичного расчёта достаточно страниц с условиями кредита и перечнем подключённых услуг.",
  },
];

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  // Incremented when the blue banner asks the widget to open the photo tab.
  const [photoSignal, setPhotoSignal] = useState<number>(0);
  // Currently opened case for the modal (null keeps the modal closed).
  const [activeCase, setActiveCase] = useState<CaseItem | null>(null);
  // Controls the hide-on-scroll-down header behaviour.
  const [hidden, setHidden] = useState<boolean>(false);
  // Index of the rotating payout ticker line on the hero teaser card.
  const [tickerIndex, setTickerIndex] = useState<number>(0);
  // Keeps the previous scroll position without triggering re-renders.
  const lastScrollY = useRef<number>(0);
  // Currently opened legal reference modal in the footer ("353" or "152").
  const [activeLawModal, setActiveLawModal] = useState<"353" | "152" | null>(null);
  // True while an existing token is being probed before the smart redirect.
  // Keeps the landing page from flashing for authenticated visitors.
  const [checkingSession, setCheckingSession] = useState<boolean>(false);
  // Reveals the delayed teal highlighter swipe behind "до 18%".
  const [markerReady, setMarkerReady] = useState<boolean>(false);
  // Number of BASE_HEADING characters typed so far (0 -> full length).
  const [typedCount, setTypedCount] = useState<number>(0);
  // Whether the trailing comma that links the base line to the options is typed.
  const [commaTyped, setCommaTyped] = useState<boolean>(false);
  // Second-line text: rotating service options, then the final phrase.
  const [line2Text, setLine2Text] = useState<string>("");
  // Controls the blinking caret shown while the typewriter animation runs.
  const [showCursor, setShowCursor] = useState<boolean>(true);

  // Typewriter scenario for the hero heading. It is orchestrated as a chain of
  // promised timeouts so every stage (type -> pause -> delete -> final phrase)
  // runs strictly in order and can be cancelled cleanly on unmount. The base
  // headline is typed from its very first character so nothing is pre-rendered.
  useEffect(() => {
    // The three rotating service options typed and erased on the second line.
    const OPTIONS = [
      "карт техпомощи",
      "независимые гарантии",
      "сервисные пакеты",
    ];
    // Final phrase typed on the second line, right after the trailing comma drops.
    const FINAL_PHRASE = "и другие допуслуги";
    // Per-character timings (ms) for typing and erasing.
    const TYPE_SPEED = 16;
    const ERASE_SPEED = 10;
    // Pause after a fully typed option before it is erased (1s so the
    // visitor has time to read each rotating option comfortably).
    const OPTION_PAUSE = 1000;
    // Delay after the whole scenario finishes before the marker swipes in.
    const MARKER_DELAY = 1600;
    // Grace delay before the whole scenario starts, so layout settles first.
    const START_DELAY = 350;

    let cancelled = false;
    const timers: Array<ReturnType<typeof setTimeout>> = [];

    // Promise-based timeout helper that also registers the timer for cleanup.
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = setTimeout(() => resolve(), ms);
        timers.push(id);
      });

    // Types a string on the second line character by character.
    const typeLine2 = async (text: string) => {
      for (let i = 1; i <= text.length; i += 1) {
        if (cancelled) return;
        setLine2Text(text.slice(0, i));
        await wait(TYPE_SPEED);
      }
    };

    // Erases the whole second line character by character.
    const eraseLine2 = async (text: string) => {
      for (let i = text.length; i >= 0; i -= 1) {
        if (cancelled) return;
        setLine2Text(text.slice(0, i));
        await wait(ERASE_SPEED);
      }
    };

    const run = async () => {
      await wait(START_DELAY);
      if (cancelled) return;

      // Step 1: type the base headline from its very first character.
      for (let i = 1; i <= BASE_HEADING.length; i += 1) {
        if (cancelled) return;
        setTypedCount(i);
        await wait(TYPE_SPEED);
      }
      if (cancelled) return;

      // Step 2: add the trailing comma that links the base line to the options.
      setCommaTyped(true);
      await wait(TYPE_SPEED);

      // Step 3: cycle through the three options on the second line.
      for (const option of OPTIONS) {
        await typeLine2(option);
        await wait(OPTION_PAUSE);
        if (cancelled) return;
        await eraseLine2(option);
      }

      // Step 4: drop the comma and type the final phrase on the second line, so
      // the completed headline reads:
      // "Верните до 18% от суммы кредита за навязанные страховки и другие допуслуги".
      if (cancelled) return;
      setCommaTyped(false);
      await wait(ERASE_SPEED);
      await typeLine2(FINAL_PHRASE);
      if (cancelled) return;

      // Hide the blinking caret once the final phrase is fully typed.
      setShowCursor(false);

      // Step 5: after a 1.6s beat, swipe the teal highlighter in.
      await wait(MARKER_DELAY);
      if (cancelled) return;
      setMarkerReady(true);
    };

    void run();

    return () => {
      cancelled = true;
      timers.forEach((id) => clearTimeout(id));
    };
  }, []);

  const router = useRouter();

  // Smart redirect: send authenticated visitors straight to their cabinet.
  useEffect(() => {
    const token = getToken();
    if (!token) return;
    let active = true;
    setCheckingSession(true);
    const probe = async () => {
      try {
        const me = await getMe();
        if (!active) return;
        const roles = me.roles ?? [];
        const isStaff = roles.includes("admin") || roles.includes("manager");
        router.replace(isStaff ? "/admin" : "/lk");
      } catch (err: unknown) {
        if (!active) return;
        const status = (err as { response?: { status?: number } })?.response?.status;
        // Expired / invalid token: drop it and stay on the landing page.
        if (status === 401) {
          clearToken();
        }
        setCheckingSession(false);
      }
    };
    void probe();
    return () => {
      active = false;
    };
  }, [router]);

  // Smart header: hide while scrolling down, reveal while scrolling up.
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY.current && currentScrollY > 80) {
        setHidden(true);
      } else {
        setHidden(false);
      }
      lastScrollY.current = currentScrollY;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Auto-rotate the payout ticker every 3.5 seconds.
  useEffect(() => {
    const id = window.setInterval(() => {
      setTickerIndex((i) => (i + 1) % PAYOUT_TICKER.length);
    }, 3500);
    return () => window.clearInterval(id);
  }, []);

  // Scrolls to the audit widget and switches it to the photo tab.
  const openPhotoAudit = useCallback(() => {
    document.getElementById("audit-widget")?.scrollIntoView({ behavior: "smooth", block: "center" });
    setPhotoSignal((n) => n + 1);
  }, []);

  // Step card indices whose numeric badge has been swapped for the step icon
  // once the card crosses the viewport middle. Keyed by index 0..3.
  const [revealedSteps, setRevealedSteps] = useState<Record<number, boolean>>({});
  // Registry of step card DOM nodes, filled by the ref callback below.
  const stepCardRefs = useRef<Array<HTMLDivElement | null>>([]);
  // Direct handle to the primary CTA button so its pop observer can watch the
  // button element itself instead of the whole banner.
  const ctaButtonRef = useRef<HTMLButtonElement | null>(null);

  // Observes all four step cards and reveals the icon badge for each one that
  // reaches the middle of the screen (rootMargin shrinks the trigger area).
  useEffect(() => {
    const nodes = stepCardRefs.current.filter((node): node is HTMLDivElement => node !== null);
    if (nodes.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const idx = Number((entry.target as HTMLElement).dataset.stepIndex);
          setRevealedSteps((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
        });
      },
      { rootMargin: "-40% 0px -40% 0px", threshold: 0 }
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  // Single IntersectionObserver driving the bespoke icon micro-animations.
  // rootMargin "0px 0px -35% 0px" shrinks the trigger area from the bottom so a
  // card fires once it crosses ~65% of the viewport height. Each target is
  // unobserved after it enters to guarantee a single, non-repeating play.
  // On desktop (>=1024px) cards carrying a `data-stagger-index` are revealed in
  // sequence with a 1.2s interval between neighbours, so a row animates one card
  // after another; on mobile they all fire together as soon as they cross 65%.
  useEffect(() => {
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>("[data-anim-card]")
    );
    if (nodes.length === 0) return;
    const timers: Array<ReturnType<typeof setTimeout>> = [];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target as HTMLElement;
          observer.unobserve(target);
          const staggerRaw = target.dataset.staggerIndex;
          const isDesktop = window.innerWidth >= 1024;
          if (isDesktop && staggerRaw !== undefined) {
            const delay = Number(staggerRaw) * 1200;
            const id = setTimeout(() => {
              target.classList.add("is-inview");
            }, delay);
            timers.push(id);
          } else {
            target.classList.add("is-inview");
          }
        });
      },
      { rootMargin: "0px 0px -35% 0px", threshold: 0 }
    );
    nodes.forEach((node) => observer.observe(node));
    return () => {
      observer.disconnect();
      timers.forEach((id) => clearTimeout(id));
    };
  }, []);

  // Dedicated IntersectionObserver for the primary CTA button. It watches the
  // button element itself (not the whole banner) and fires the one-shot pop the
  // moment the button crosses the lower third of the viewport. The "-32%"
  // bottom rootMargin leaves a band covering 68% of the viewport height from
  // the top, so the trigger sits right at the lower-third boundary.
  useEffect(() => {
    const node = ctaButtonRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-inview");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -32% 0px", threshold: 0 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="bg-[#F4F7FB] text-slate-900 min-h-screen font-sans">
      {/* Session probe overlay: shown briefly to avoid flashing the landing
          page for a visitor who already has a valid token. */}
      {checkingSession && (
        <div className="fixed inset-0 z-50 bg-[#F4F7FB] flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8]" />
          <p className="text-sm font-medium text-slate-500">
            Переходим в ваш кабинет…
          </p>
        </div>
      )}
      {/* Smart header: hides on scroll down, reappears on scroll up */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200/60 transition-transform duration-300 ${
          hidden ? "-translate-y-full" : "translate-y-0"
        }`}
      >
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

      <main className="pt-16 sm:pt-20">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 pt-4 pb-12 sm:pt-8 sm:pb-16 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-6 lg:gap-8 px-1.5 sm:px-0">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Clickable law badge opening the 353-FZ reference modal */}
              <button
                type="button"
                onClick={() => setActiveLawModal("353")}
                className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 rounded-full px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold text-[rgb(6,25,69)] cursor-pointer hover:bg-blue-100/80 hover:border-blue-300 transition mb-1"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                353-ФЗ • Действующие и закрытые кредиты
              </button>
              {/* Clickable law badge opening the 152-FZ reference modal */}
              <button
                type="button"
                onClick={() => setActiveLawModal("152")}
                className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 rounded-full px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold text-[rgb(6,25,69)] cursor-pointer hover:bg-blue-100/80 hover:border-blue-300 transition mb-1"
              >
                <FileLock2 className="w-4 h-4 text-[#1D4ED8]" />
                Работаем в соответствии с 152-ФЗ
              </button>
            </div>

            <h1 className="text-[30px] min-h-[168px] sm:min-h-[136px] leading-[1.28] sm:leading-[1.24] sm:text-4xl lg:text-[42px] font-black tracking-tight text-[rgb(6,25,69)] mt-3.5 sm:mt-4">
              {/* SEO copy: crawlers read the complete headline straight from the
                  static HTML, before any client-side typewriter work begins. */}
              <span className="sr-only">
                Верните до 18% от суммы кредита за навязанные страховки и другие допуслуги
              </span>
              {/* Visible animation: the base headline types itself from the very
                  first character, then the options and the final phrase follow on
                  the second line. The whole visible copy stays hidden from AT
                  because the sr-only span above already carries the full text. */}
              <span aria-hidden="true" className="block">
                {/* Line 1: base headline typed character by character. */}
                <span className="block">
                  {BASE_HEADING.slice(0, Math.min(typedCount, HEADING_MID_START))}
                  {typedCount > HEADING_MID_START && (
                    <span className="relative inline-block z-0">
                      {/* Teal highlighter marker sits behind the whole "до 18%" trio. */}
                      <span
                        aria-hidden="true"
                        className={
                          markerReady
                            ? "animate-hero-marker absolute -inset-x-1.5 bottom-0.5 sm:bottom-1 h-[58%] rounded-[6px] bg-[#2DD4BF]/65 -rotate-[0.8deg] -skew-x-6 pointer-events-none -z-10"
                            : "opacity-0"
                        }
                      />
                      {/* "до " stays in the regular weight. */}
                      {"до ".slice(0, Math.max(0, Math.min(typedCount - HEADING_MID_START, 3)))}
                      {/* "18%" is emphasised with a larger, heavier weight. */}
                      <span className="text-[1.15em] font-black">
                        {"18%".slice(0, Math.max(0, Math.min(typedCount - 11, 3)))}
                      </span>
                    </span>
                  )}
                  {typedCount > HEADING_MID_END
                    ? BASE_HEADING.slice(HEADING_MID_END, typedCount)
                    : ""}
                  {commaTyped ? "," : ""}
                  {/* Caret flashes at the end of line 1 while line 2 is still empty. */}
                  {showCursor && !line2Text ? (
                    <span className="hero-cursor" aria-hidden="true" />
                  ) : null}
                </span>
                {/* Line 2: rotating service options, then the final phrase. */}
                <span className="block">
                  {line2Text}
                  {showCursor && line2Text ? (
                    <span className="hero-cursor" aria-hidden="true" />
                  ) : null}
                </span>
              </span>
            </h1>

            <p className="mt-3.5 sm:mt-4 text-[15px] sm:text-lg leading-[1.55] text-slate-600 max-w-2xl">
              Узнайте предварительную сумму за 30 секунд. Подробный аудит договора и план возврата подготовим за 15 минут — оплата комиссии только после зачисления денег на карту.
            </p>

            {/* Mobile-only audit calculator, placed right under the subtitle */}
            <div className="block lg:hidden mt-6 lg:mt-0 -mx-1.5 sm:mx-0">
              <Calculator photoSignal={photoSignal} />
            </div>

            {/* Block 3: 7-day payout teaser */}
            <div>
              {/* Interactive payout teaser: 7-day total + rotating real refunds.
                  The teal reveal is applied to the whole outer card so the fill
                  sweeps across the entire plate, not just the link strip. */}
              <div
                data-anim-card
                data-stagger-index={0}
                className="anim-teal-card border border-cyan-100 shadow-sm rounded-2xl p-5"
              >
                <div className="flex items-center gap-2.5 mb-3">
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-500 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500" />
                  </span>
                  <span className="text-sm font-semibold text-[rgb(6,25,69)]">
                    Выплачено клиентам за последние 7 дней: 725 000 ₽
                  </span>
                </div>
                <div className="min-h-[40px] flex items-center bg-white border border-slate-200 rounded-xl px-3 py-2">
                  <span className="text-xs sm:text-sm font-medium text-slate-700 leading-snug">
                    {PAYOUT_TICKER[tickerIndex]}
                  </span>
                </div>
                <div className="px-5 py-3.5 -mx-5 -mb-5 mt-4 rounded-b-2xl">
                  <a
                    href="#cases"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:gap-2.5 transition-all"
                  >
                    Смотреть реальные кейсы и чеки ↓
                  </a>
                </div>
              </div>
            </div>

            {/* Block 4: three advantage cards — tight vertical rhythm on mobile */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
              <div data-anim-card data-stagger-index={0} className="bg-white border border-slate-100 shadow-sm rounded-2xl p-5 h-full flex flex-col">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-primary flex items-center justify-center mb-3 overflow-hidden">
                  <ShieldCheck className="anim-shield w-5 h-5" />
                </div>
                <div className="text-[rgb(6,25,69)] font-bold text-lg mb-1">Работаем по 353-ФЗ</div>
                <div className="text-sm text-slate-600 leading-relaxed">Официальное досудебное взыскание услуг</div>
              </div>
              <div data-anim-card data-stagger-index={1} className="bg-white border border-slate-100 shadow-sm rounded-2xl p-5 h-full flex flex-col">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-primary flex items-center justify-center mb-3 overflow-hidden">
                  <Compass className="anim-compass w-5 h-5" />
                </div>
                <div className="text-[rgb(6,25,69)] font-bold text-lg mb-1">Контроль каждого шага</div>
                <div className="text-sm text-slate-600 leading-relaxed">Вы сами управляете процессом отправки писем</div>
              </div>
              <div data-anim-card data-stagger-index={2} className="bg-white border border-slate-100 shadow-sm rounded-2xl p-5 h-full flex flex-col">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-primary flex items-center justify-center mb-3 overflow-hidden">
                  <Coins className="anim-coin w-5 h-5" />
                </div>
                <div className="text-[rgb(6,25,69)] font-bold text-lg mb-1">Постоплата 0 ₽</div>
                <div className="text-sm text-slate-600 leading-relaxed">Комиссия только за результат</div>
              </div>
            </div>

            {/* Block 5: compact social proof plate — desktop only, keeps bottom alignment with the calculator */}
            <div className="hidden lg:flex items-center gap-2.5 bg-blue-50/60 border border-blue-100 rounded-2xl px-4 py-3 text-sm text-slate-700">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
              <span className="font-medium">Средний возврат клиентов — 164 000 ₽ • Срок от 10 дней</span>
            </div>
          </div>

          {/* Right column: desktop-only audit calculator */}
          <div className="hidden lg:flex lg:col-span-5 lg:flex-col lg:max-w-[460px] lg:w-full lg:ml-auto">
            <Calculator photoSignal={photoSignal} />
          </div>
        </div>
      </section>

      {/* Refund Categories Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div data-anim-card className="text-center max-w-3xl mx-auto mb-10">
          <h2 className="text-3xl font-extrabold tracking-tight text-[rgb(6,25,69)] sm:text-4xl">
            Какие переплаты мы <span className="section-marker">возвращаем</span>
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {REFUND_CATEGORIES.map(({ icon: Icon, title, text }, idx) => (
            <div
              key={idx}
              data-anim-card
              data-stagger-index={idx}
              className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-100 shadow-sm hover:shadow-md transition-all h-full flex flex-col"
            >
              <div className="bg-blue-50 text-primary w-10 h-10 rounded-xl flex items-center justify-center mb-4 overflow-hidden">
                <Icon
                  className={`w-5 h-5 ${["anim-heartbeat", "anim-pin", "anim-unlock", "anim-box"][idx] ?? ""}`}
                />
              </div>
              <h3 className="text-base font-bold text-[rgb(6,25,69)] mb-2">{title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>

        {/* Accent advantage card: refunds are still possible after bankruptcy / with delays */}
        <div data-anim-card data-stagger-index={0} className="anim-cyan-card border mt-5 sm:mt-6 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="anim-cyan-icon anim-teal-icon w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
            <Gavel className="anim-gavel w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[rgb(6,25,69)] mb-2">
              Работаем даже после банкротства и при просрочках
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Прошедшая процедура банкротства (127-ФЗ), закрытый кредит или наличие просрочек не лишают вас права вернуть незаконно навязанные страховки и сертификаты в пределах 3 лет.
            </p>
          </div>
        </div>
      </section>


      {/* Steps Section */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 border-t border-slate-200/50">
        <div data-anim-card className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold tracking-tight text-[rgb(6,25,69)] sm:text-4xl">
            <span className="section-marker">Сделаем</span> всё по шагам
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Процесс полностью прозрачен, автоматизирован и разработан нашими юристами-практиками
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {[
            { step: "01", icon: CalculatorIcon, title: "Экспресс-аудит на сайте", text: "Укажите параметры кредита или загрузите фото договора, чтобы сразу оценить потенциал возврата." },
            { step: "02", icon: FileSearch, title: "Анализ договора и чат с менеджером", text: "Перейдите в Личный кабинет или Telegram: загрузите страницы договора, а эксперт проверит условия и даст точный расчёт." },
            { step: "03", icon: Scale, title: "Стратегия и формирование документов", text: "Наши юристы выстраивают индивидуальную тактику под ваш банк и поэтапно готовят выверенные документы на каждый ответ кредитора." },
            { step: "04", icon: BadgeCheck, title: "Законное решение и деньги на карте", text: "Доводим переписку до официального решения, после чего банк переводит средства на ваши реквизиты." }
          ].map((item, idx) => {
            const StepIcon = item.icon;
            const isRevealed = Boolean(revealedSteps[idx]);
            // The 4th card (idx 3) gets the teal fill animation treatment.
            const isTeal = idx === 3;
            return (
              <div
                key={idx}
                ref={(node) => {
                  stepCardRefs.current[idx] = node;
                }}
                data-step-index={idx}
                {...(isTeal ? { "data-anim-card": true } : {})}
                data-stagger-index={idx}
                className={`rounded-3xl p-6 sm:p-7 shadow-sm flex flex-col justify-between hover:shadow-md transition-all h-full ${
                  isTeal
                    ? "anim-cyan-card"
                    : "bg-white border border-slate-100"
                }`}
              >
                <div>
                  {/* Badge swaps from the numeric step to the step icon once the card reaches the viewport middle. */}
                  <span
                    className={`inline-flex items-center justify-center text-sm font-extrabold px-3 py-1.5 rounded-xl transition-all duration-300 ${
                      isRevealed
                        ? isTeal
                          ? "step-badge-solid-teal scale-110"
                          : "bg-primary text-white scale-110"
                        : "bg-blue-50 text-blue-600 scale-100"
                    }`}
                  >
                    {isRevealed ? (
                      <StepIcon className="anim-flip-icon w-4 h-4" />
                    ) : (
                      item.step
                    )}
                  </span>
                  <h3 className="text-lg font-bold text-[rgb(6,25,69)] mt-6 mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Persistence Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div data-anim-card className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <h2 className="text-3xl font-extrabold tracking-tight text-[rgb(6,25,69)] sm:text-4xl">
            Почему пытаясь вернуть законный процент большинство людей сдаются — а наши клиенты <span className="section-marker">получают деньги</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between">
            {/* Top group of transparent text blocks without card backgrounds or borders */}
            <div className="space-y-4">
              {/* Transparent block without a card background or border */}
              <div data-anim-card className="flex items-start gap-3.5 px-1 py-1 text-slate-600 text-base sm:text-[18px] leading-[1.6]">
                <AlertCircle className="anim-reject w-5 h-5 text-slate-400 shrink-0 mt-1.5" />
                <span>
                  Более 80% самостоятельных попыток вернуть средства заканчиваются отказом, потому что банки и страховые используют штат профильных юристов и сложные формулировки договоров.
                </span>
              </div>
              {/* Transparent block without a card background or border */}
              <div data-anim-card className="flex items-start gap-3.5 px-1 py-1 text-slate-600 text-base sm:text-[18px] leading-[1.6]">
                <Scale className="anim-scales w-5 h-5 text-slate-400 shrink-0 mt-1.5" />
                <span>
                  Решают не общие советы из интернета, а узкопрофильный опыт, знание практики по 353-ФЗ и точные юридические формулировки. Именно на этом этапе большинство заёмщиков сдаётся — и теряет деньги, которые могло вернуть.
                </span>
              </div>
            </div>
            {/* Soft emerald card highlighting the dedicated in-house legal team */}
            <div data-anim-card data-stagger-index={0} className="anim-cyan-card border mt-6 lg:mt-8 flex items-start gap-3.5 rounded-2xl p-4 sm:p-5 text-slate-800 font-medium text-base sm:text-[18px] leading-[1.6]">
              <ShieldCheck className="anim-shield anim-cyan-text-icon w-5 h-5 shrink-0 mt-1.5" />
              <span>
                В нашей команде работают специализированные юристы по работе с банками и страховыми, которые ведут дело на каждом этапе до реального зачисления средств.
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 mt-8 lg:mt-0">
            {/* Mobile-only subheading introducing the four cards on small screens. */}
            <p data-anim-card className="block lg:hidden text-center text-2xl sm:text-3xl font-extrabold text-[rgb(6,25,69)] leading-tight mb-5">
              Как мы доводим дело до <span className="section-marker">выплаты</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { icon: FileWarning, title: "Шаблонный отказ", text: "Банк рассчитывает, что после отписки вы сдадитесь. Это только начало.", anim: "anim-reject" },
                { icon: Repeat, title: "Повторное обращение", text: "Готовим апелляцию с правовым обоснованием и расчётом суммы.", anim: "anim-cycle" },
                { icon: Gavel, title: "Досудебная претензия", text: "Составляем юридически грамотные требования по 353-ФЗ, которые нельзя проигнорировать.", anim: "anim-scales" },
                { icon: Landmark, title: "Жалоба финуполномоченному", text: "Подключаем финансового уполномоченного, когда банк упорствует. Добиваемся возврата средств.", anim: "anim-win" },
              ].map(({ icon: Icon, title, text, anim }, idx) => (
                <div
                  data-anim-card
                  data-stagger-index={idx}
                  key={idx}
                  className={`rounded-2xl border p-5 flex flex-col justify-start ${
                    idx === 3
                      ? "anim-cyan-card"
                      : "border-white bg-white/85 shadow-[0_4px_20px_rgba(15,23,42,0.03)]"
                  }`}
                >
                  {/* First card uses a rose document icon, the emerald card uses emerald, the rest the blue primary accent */}
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3.5 overflow-hidden ${
                      idx === 0
                        ? "bg-rose-50 text-rose-500"
                        : idx === 3
                        ? "anim-cyan-icon anim-teal-icon"
                        : "bg-blue-50 text-primary"
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${anim}`} />
                  </div>
                  <h3 className="text-sm font-bold text-[rgb(6,25,69)] mb-1.5">{title}</h3>
                  <p className="text-xs leading-relaxed text-slate-500">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Blue Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white rounded-3xl p-8 sm:p-12 shadow-xl shadow-blue-600/10 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="space-y-4 max-w-2xl text-center lg:text-left">
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Получите подробный аудит вашего кредита за 15 мин</h3>
            <p className="text-blue-100 text-sm sm:text-base leading-relaxed">Загрузите страницы договора, и наши специалисты рассчитают реальную сумму возврата и составят пошаговый план действий.</p>
          </div>
          <button
            type="button"
            ref={ctaButtonRef}
            onClick={openPhotoAudit}
            className="anim-btn-pop bg-white text-primary hover:bg-blue-50 font-bold px-8 py-4 rounded-xl shadow-md transition-all shrink-0"
          >
            Загрузить договор
          </button>
        </div>
      </section>

      {/* Cases Section */}
      <section id="cases" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold tracking-tight text-[rgb(6,25,69)] sm:text-4xl">
            Реальные возвраты клиентов
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Реальные результаты работы нашей системы за последний месяц
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {CASES.map((item, idx) => (
            <button
              key={item.slug}
              type="button"
              data-anim-card
              data-stagger-index={idx}
              onClick={() => setActiveCase(item)}
              className="text-left bg-white rounded-3xl p-6 sm:p-7 border border-blue-100/60 shadow-sm hover:shadow-md transition-all flex flex-col h-full"
            >
              <div className="flex justify-between items-start mb-6">
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <BankLogo bank={item.bank} className="w-5 h-5" />
                  {item.bank}
                </span>
                <span
                  className="anim-shimmer bg-blue-50 text-primary text-xs font-extrabold px-3 py-1 rounded-full overflow-hidden"
                >
                  {item.amountReturned}
                </span>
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
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold tracking-tight text-[rgb(6,25,69)]">
            Частые вопросы
          </h2>
        </div>

        {/* SEO structured data: FAQPage generated from all FAQ_ITEMS entries */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: FAQ_ITEMS.map((item) => ({
                "@type": "Question",
                name: item.q,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: item.a,
                },
              })),
            }),
          }}
        />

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
      </main>

      {/* Footer */}
      <footer className="bg-[rgb(5,20,55)] text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">
            {/* Column 1: brand */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="bg-primary text-white p-1.5 rounded-lg">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="text-lg font-bold tracking-tight text-white">Vernicredit</span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                Сервис юридической и информационно-аналитической помощи по возврату навязанных страховок и дополнительных услуг по кредитам.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveLawModal("353")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 bg-slate-800 border border-slate-700 rounded-full px-3 py-1 cursor-pointer hover:border-blue-400 hover:bg-white/10 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                  353-ФЗ
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLawModal("152")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 bg-slate-800 border border-slate-700 rounded-full px-3 py-1 cursor-pointer hover:border-blue-400 hover:bg-white/10 transition"
                >
                  <FileLock2 className="w-3.5 h-3.5 text-cyan-400" />
                  152-ФЗ
                </button>
              </div>
            </div>

            {/* Column 2: navigation */}
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Навигация</h3>
              <ul className="space-y-3 text-sm">
                {FOOTER_NAV.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="text-slate-400 hover:text-white transition-colors">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: real case pages */}
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Практика возвратов</h3>
              <ul className="space-y-3 text-sm">
                {CASES.map((item) => (
                  <li key={item.slug}>
                    <Link href={`/cases/${item.slug}`} className="text-slate-400 hover:text-white transition-colors">
                      {item.bank} • {item.creditType}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: legal documents and support */}
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Документы и связь</h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <Link href="/offer" className="text-slate-400 hover:text-white transition-colors">
                    Публичная оферта
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="text-slate-400 hover:text-white transition-colors">
                    Политика конфиденциальности (152-ФЗ)
                  </Link>
                </li>
                <li>
                  <a
                    href="https://t.me/vernicredit_support"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
                  >
                    Чат с менеджером в Telegram
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom legal bar */}
          <div className="mt-12 pt-8 border-t border-slate-800 space-y-4">
            <p className="text-xs text-slate-500 leading-relaxed">
              © 2026 Vernicredit. Все права защищены. Сервис оказывает информационно-аналитические услуги в рамках Федерального закона № 353-ФЗ «О потребительском кредите (займе)». Мы не являемся банком или страховой компанией и не принимаем кредитных решений. Результат возврата зависит от условий конкретного договора.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
              <p className="leading-relaxed">
                ИП <span className="text-slate-400">[Указать ФИО]</span> • ИНН <span className="text-slate-400">[Указать ИНН]</span> • ОГРНИП <span className="text-slate-400">[Указать ОГРНИП]</span>
              </p>
              <p className="text-slate-600">Реквизиты заполняются перед публичным запуском сервиса.</p>
            </div>
          </div>
        </div>
      </footer>

      {/* Footer overscroll safety extender: paints an extra strip of the footer
          color below the footer so a fast upward rubber-band scroll on mobile
          never exposes the browser's light system bar at the very bottom. */}
      <div aria-hidden="true" className="h-24 -mb-24 bg-[rgb(6,25,69)] pointer-events-none" />

      {/* Legal reference modal (353-FZ / 152-FZ excerpts) */}
      {activeLawModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setActiveLawModal(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-slate-100">
              <div className="flex items-start gap-3">
                <span className="bg-cyan-100 text-cyan-700 w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
                  {activeLawModal === "353" ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : (
                    <FileLock2 className="w-5 h-5" />
                  )}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-[rgb(6,25,69)] leading-snug">
                  {activeLawModal === "353"
                    ? "Федеральный закон № 353-ФЗ «О потребительском кредите (займе)»"
                    : "Федеральный закон № 152-ФЗ «О персональных данных»"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveLawModal(null)}
                aria-label="Закрыть"
                className="text-slate-400 hover:text-slate-700 transition shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 text-sm text-slate-600 leading-relaxed">
              {activeLawModal === "353" ? (
                <>
                  <p>
                    <span className="font-semibold text-slate-800">Ст. 7</span> — запрещено
                    обусловливать выдачу потребительского кредита (займа) обязательным
                    приобретением платных дополнительных услуг (страхование, сервисные
                    карты, юридические сертификаты). Заёмщик вправе отказаться от таких
                    услуг и потребовать возврата уплаченных средств.
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">Ст. 7, ч. 2.7</span> —
                    в течение 30 календарных дней с даты заключения договора
                    («период охлаждения») заёмщик вправе отказаться от навязанной
                    страховки и допуслуг с возвратом 100% уплаченной суммы.
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">Ст. 11</span> — при
                    досрочном погашении кредита заёмщик вправе вернуть часть страховой
                    премии пропорционально неиспользованному сроку страхования.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <span className="font-semibold text-slate-800">Ст. 6</span> — обработка
                    персональных данных допускается исключительно с согласия субъекта и
                    только в целях, для которых они предоставлены, — в нашем случае для
                    проведения аудита кредитного договора.
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">Ст. 9</span> — согласие
                    на обработку персональных данных должно быть конкретным,
                    информированным и сознательным; субъект вправе отозвать его в любой
                    момент.
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">Ст. 19</span> — оператор
                    обязан применять правовые, организационные и технические меры защиты
                    при передаче и хранении документов; передача персональных данных
                    третьим лицам без законных оснований запрещена.
                  </p>
                </>
              )}
            </div>

            <div className="p-5 sm:p-6 pt-0">
              <button
                type="button"
                onClick={() => setActiveLawModal(null)}
                className="w-full bg-[rgb(6,25,69)] hover:bg-[rgb(6,25,69)]/90 text-white font-semibold rounded-xl py-3 px-6 transition-all duration-200"
              >
                Понятно
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


