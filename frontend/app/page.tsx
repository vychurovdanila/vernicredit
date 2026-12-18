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
// The "РґРѕ 18%" fragment (character range [8, 14)) is rendered with emphasis.
const BASE_HEADING = "Р’РµСЂРЅРёС‚Рµ РґРѕ 18% РѕС‚ СЃСѓРјРјС‹ РєСЂРµРґРёС‚Р° Р·Р° РЅР°РІСЏР·Р°РЅРЅС‹Рµ СЃС‚СЂР°С…РѕРІРєРё";
const HEADING_MID_START = 8;
const HEADING_MID_END = 14;

// Rotating payout ticker items shown on the hero teaser card.
const PAYOUT_TICKER = [
  "Рў-Р‘Р°РЅРє вЂў РђРІС‚РѕРєСЂРµРґРёС‚ вЂ” РІРѕР·РІСЂР°С‰РµРЅРѕ 184 000 в‚Ѕ Р·Р° 12 РґРЅРµР№",
  "РЎР±РµСЂР±Р°РЅРє вЂў РџРѕС‚СЂРµР±РєСЂРµРґРёС‚ вЂ” РІРѕР·РІСЂР°С‰РµРЅРѕ 96 500 в‚Ѕ Р·Р° 9 РґРЅРµР№",
  "Р’РўР‘ вЂў РђРІС‚РѕРєСЂРµРґРёС‚ вЂ” РІРѕР·РІСЂР°С‰РµРЅРѕ 240 000 в‚Ѕ Р·Р° 14 РґРЅРµР№",
];

// Footer navigation anchors reused on both desktop and mobile layouts.
const FOOTER_NAV = [
  { label: "РљР°Р»СЊРєСѓР»СЏС‚РѕСЂ Рё Р°СѓРґРёС‚", href: "/#audit-widget" },
  { label: "Р­С‚Р°РїС‹ СЂР°Р±РѕС‚С‹", href: "/#how-it-works" },
  { label: "Р РµР°Р»СЊРЅС‹Рµ РєРµР№СЃС‹", href: "/#cases" },
  { label: "Р’РѕРїСЂРѕСЃС‹ Рё РѕС‚РІРµС‚С‹", href: "/#faq" },
  { label: "Р›РёС‡РЅС‹Р№ РєР°Р±РёРЅРµС‚", href: "/lk" },
];

const REFUND_CATEGORIES = [
  {
    icon: HeartPulse,
    title: "РЎС‚СЂР°С…РѕРІР°РЅРёРµ Р¶РёР·РЅРё Рё Р·РґРѕСЂРѕРІСЊСЏ",
    text: "Р’РѕР·РІСЂР°С‚ РїРѕР»РЅРѕР№ СЃС‚РѕРёРјРѕСЃС‚Рё РІ РїРµСЂРёРѕРґ РѕС…Р»Р°Р¶РґРµРЅРёСЏ (30 РґРЅРµР№) РёР»Рё РїСЂРѕРїРѕСЂС†РёРѕРЅР°Р»СЊРЅРѕ РѕСЃС‚Р°С‚РєСѓ СЃСЂРѕРєР° РїСЂРё РґРѕСЃСЂРѕС‡РЅРѕРј РїРѕРіР°С€РµРЅРёРё.",
  },
  {
    icon: MapPinned,
    title: "РљР°СЂС‚С‹ РїРѕРјРѕС‰Рё РЅР° РґРѕСЂРѕРіР°С…",
    text: "РўРµС…РїРѕРјРѕС‰СЊ, СЌРІР°РєСѓР°С†РёСЏ, СЋСЂРёРґРёС‡РµСЃРєРёРµ СЃРµСЂС‚РёС„РёРєР°С‚С‹ Р°РІС‚РѕСЃР°Р»РѕРЅРѕРІ вЂ” РІРѕР·РІСЂР°С‰Р°СЋС‚СЃСЏ Р±РµР· РІР»РёСЏРЅРёСЏ РЅР° СЃС‚Р°РІРєСѓ РїРѕ РєСЂРµРґРёС‚Сѓ.",
  },
  {
    icon: FileLock2,
    title: "РќРµР·Р°РІРёСЃРёРјС‹Рµ РіР°СЂР°РЅС‚РёРё Рё РѕРїС†РёРё",
    text: "РЎРєСЂС‹С‚С‹Рµ РєРѕРјРёСЃСЃРёРё Р·Р° СЃРЅРёР¶РµРЅРёРµ СЃС‚Р°РІРєРё, РЎРњРЎ-РїР°РєРµС‚С‹ Рё РЅР°РІСЏР·Р°РЅРЅС‹Рµ СЃРµСЂРІРёСЃРЅС‹Рµ РєРѕРЅС‚СЂР°РєС‚С‹.",
  },
  {
    icon: Archive,
    title: "Р—Р°РєСЂС‹С‚С‹Рµ РєСЂРµРґРёС‚С‹ (РґРѕ 3 Р»РµС‚)",
    text: "РџСЂРѕРІРµСЂСЏРµРј Р°СЂС…РёРІРЅС‹Рµ РґРѕРіРѕРІРѕСЂС‹ РїРѕ Р°РІС‚РѕРєСЂРµРґРёС‚Р°Рј Рё РїРѕС‚СЂРµР±РёС‚РµР»СЊСЃРєРёРј РєСЂРµРґРёС‚Р°Рј, РґР°Р¶Рµ РµСЃР»Рё РІС‹ РґР°РІРЅРѕ РІСЃС‘ РІС‹РїР»Р°С‚РёР»Рё.",
  },
];

const FAQ_ITEMS = [
  {
    q: "Р—Р°РєРѕРЅРЅРѕ Р»Рё РІРѕР·РІСЂР°С‰Р°С‚СЊ СЃС‚СЂР°С…РѕРІРєСѓ?",
    a: "Р”Р°, РІ СЃРѕРѕС‚РІРµС‚СЃС‚РІРёРё СЃ Р¤РµРґРµСЂР°Р»СЊРЅС‹Рј Р·Р°РєРѕРЅРѕРј в„– 353-Р¤Р— В«Рћ РїРѕС‚СЂРµР±РёС‚РµР»СЊСЃРєРѕРј РєСЂРµРґРёС‚РµВ» РІС‹ РёРјРµРµС‚Рµ РїРѕР»РЅРѕРµ РїСЂР°РІРѕ РѕС‚РєР°Р·Р°С‚СЊСЃСЏ РѕС‚ Р±РѕР»СЊС€РёРЅСЃС‚РІР° СЃС‚СЂР°С…РѕРІРѕРє РІ С‚РµС‡РµРЅРёРµ В«РїРµСЂРёРѕРґР° РѕС…Р»Р°Р¶РґРµРЅРёСЏВ» РёР»Рё РїСЂРѕРїРѕСЂС†РёРѕРЅР°Р»СЊРЅРѕ РІРµСЂРЅСѓС‚СЊ С‡Р°СЃС‚СЊ РїСЂРµРјРёРё РїСЂРё РґРѕСЃСЂРѕС‡РЅРѕРј РїРѕРіР°С€РµРЅРёРё РєСЂРµРґРёС‚Р°.",
  },
  {
    q: "РџРѕРІС‹СЃРёС‚ Р»Рё Р±Р°РЅРє РїСЂРѕС†РµРЅС‚РЅСѓСЋ СЃС‚Р°РІРєСѓ?",
    a: "РћС‚РєР»СЋС‡РµРЅРёРµ РЅР°РІСЏР·Р°РЅРЅС‹С… РґРѕРїСѓСЃР»СѓРі (РєР°СЂС‚С‹ РїРѕРјРѕС‰Рё РЅР° РґРѕСЂРѕРіР°С…, СЃРµСЂС‚РёС„РёРєР°С‚С‹) РїРѕ 353-Р¤Р— РЅРµ РІР»РёСЏРµС‚ РЅР° СЃС‚Р°РІРєСѓ. Р•СЃР»Рё СЃС‚СЂР°С…РѕРІРєР° РїСЂРѕРїРёСЃР°РЅР° РІ РґРѕРіРѕРІРѕСЂРµ РєР°Рє СѓСЃР»РѕРІРёРµ СЃРєРёРґРєРё, РЅР°С€ Р±РµСЃРїР»Р°С‚РЅС‹Р№ Р°СѓРґРёС‚ Р·Р°СЂР°РЅРµРµ РїРѕРєР°Р¶РµС‚ СЂР°СЃС‡С‘С‚ РІС‹РіРѕРґС‹ РґРѕ РїРѕРґР°С‡Рё Р·Р°СЏРІР»РµРЅРёСЏ.",
  },
  {
    q: "РЎРєРѕР»СЊРєРѕ СЃС‚РѕСЏС‚ РІР°С€Рё СѓСЃР»СѓРіРё?",
    a: "РњС‹ СЂР°Р±РѕС‚Р°РµРј РїРѕ СЃРёСЃС‚РµРјРµ РїРѕСЃС‚РѕРїР»Р°С‚С‹. Р‘РµСЃРїР»Р°С‚РЅС‹Р№ Р°СѓРґРёС‚ Рё РіРµРЅРµСЂР°С†РёСЏ РґРѕРєСѓРјРµРЅС‚РѕРІ вЂ” 0 в‚Ѕ. РќР°С€Р° РєРѕРјРёСЃСЃРёСЏ РІС‹РїР»Р°С‡РёРІР°РµС‚СЃСЏ С‚РѕР»СЊРєРѕ РІ СЃР»СѓС‡Р°Рµ СѓСЃРїРµС€РЅРѕРіРѕ РІРѕР·РІСЂР°С‚Р° СЃСЂРµРґСЃС‚РІ РЅР° РІР°С€Сѓ РєР°СЂС‚Сѓ.",
  },
  {
    q: "РќСѓР¶РЅРѕ Р»Рё РёРґС‚Рё РІ СЃСѓРґ?",
    a: "Р‘РѕР»РµРµ 90% РґРµР» СѓСЃРїРµС€РЅРѕ СЂРµС€Р°СЋС‚СЃСЏ РЅР° РґРѕСЃСѓРґРµР±РЅРѕР№ СЃС‚Р°РґРёРё Р±Р»Р°РіРѕРґР°СЂСЏ РїСЂРѕС„РµСЃСЃРёРѕРЅР°Р»СЊРЅРѕ РїРѕРґРіРѕС‚РѕРІР»РµРЅРЅС‹Рј РїСЂРµС‚РµРЅР·РёСЏРј РІ Р±Р°РЅРє РёР»Рё СЃС‚СЂР°С…РѕРІСѓСЋ РєРѕРјРїР°РЅРёСЋ С‡РµСЂРµР· РЅР°С€ СЃРµСЂРІРёСЃ.",
  },
  {
    q: "РњРѕР¶РЅРѕ Р»Рё РІРµСЂРЅСѓС‚СЊ РґРµРЅСЊРіРё, РµСЃР»Рё СЏ РїСЂРѕС…РѕРґРёР» РїСЂРѕС†РµРґСѓСЂСѓ Р±Р°РЅРєСЂРѕС‚СЃС‚РІР° РёР»Рё Р±С‹Р»Рё РїСЂРѕСЃСЂРѕС‡РєРё?",
    a: "Р”Р°. РџСЂРѕС†РµРґСѓСЂР° Р±Р°РЅРєСЂРѕС‚СЃС‚РІР° (127-Р¤Р—) СЃРїРёСЃС‹РІР°РµС‚ Р·Р°РґРѕР»Р¶РµРЅРЅРѕСЃС‚СЊ РїРµСЂРµРґ Р±Р°РЅРєРѕРј, РЅРѕ РЅРµ РѕС‚РјРµРЅСЏРµС‚ С„Р°РєС‚ РЅРµР·Р°РєРѕРЅРЅРѕРіРѕ РЅР°РІСЏР·С‹РІР°РЅРёСЏ РїР»Р°С‚РЅС‹С… СѓСЃР»СѓРі РІ РїСЂРѕС€Р»РѕРј. РќР°С€Рё СЋСЂРёСЃС‚С‹-РїСЂР°РєС‚РёРєРё СѓСЃРїРµС€РЅРѕ РІРѕР·РІСЂР°С‰Р°СЋС‚ С‚Р°РєРёРµ РїРµСЂРµРїР»Р°С‚С‹ РІ РїСЂРµРґРµР»Р°С… 3-Р»РµС‚РЅРµРіРѕ СЃСЂРѕРєР° РёСЃРєРѕРІРѕР№ РґР°РІРЅРѕСЃС‚Рё.",
  },
  {
    q: "Р’ С‡С‘Рј СЂР°Р·РЅРёС†Р° РјРµР¶РґСѓ РІРѕР·РІСЂР°С‚РѕРј РІ РїРµСЂРІС‹Рµ 30 РґРЅРµР№ Рё РїРѕ Р·Р°РєСЂС‹С‚РѕРјСѓ РєСЂРµРґРёС‚Сѓ?",
    a: "Р’ С‚РµС‡РµРЅРёРµ 30 РєР°Р»РµРЅРґР°СЂРЅС‹С… РґРЅРµР№ СЃ РґР°С‚С‹ РѕС„РѕСЂРјР»РµРЅРёСЏ РґРµР№СЃС‚РІСѓРµС‚ В«РїРµСЂРёРѕРґ РѕС…Р»Р°Р¶РґРµРЅРёСЏВ» (353-Р¤Р—) вЂ” РјРѕР¶РЅРѕ РІРµСЂРЅСѓС‚СЊ РґРѕ 100% СЃС‚РѕРёРјРѕСЃС‚Рё СЃС‚СЂР°С…РѕРІРєРё Рё РґРѕРїСѓСЃР»СѓРі. Р•СЃР»Рё РєСЂРµРґРёС‚ Р·Р°РєСЂС‹С‚ РґРѕСЃСЂРѕС‡РЅРѕ РёР»Рё РїСЂРѕС€Р»Рѕ Р±РѕР»СЊС€Рµ 30 РґРЅРµР№ (РЅРѕ РЅРµ Р±РѕР»РµРµ 3 Р»РµС‚ РїРѕСЃР»Рµ Р·Р°РєСЂС‹С‚РёСЏ), РІРѕР·РІСЂР°С‰Р°РµС‚СЃСЏ С‡Р°СЃС‚СЊ СЃСѓРјРјС‹ Р·Р° РЅРµРёСЃРїРѕР»СЊР·РѕРІР°РЅРЅС‹Р№ СЃСЂРѕРє РёР»Рё РїРѕР»РЅР°СЏ СЃС‚РѕРёРјРѕСЃС‚СЊ РЅР°РІСЏР·Р°РЅРЅС‹С… СЃРµСЂС‚РёС„РёРєР°С‚РѕРІ.",
  },
  {
    q: "Р’РѕР·РІСЂР°С‰Р°РµС‚Рµ Р»Рё РІС‹ РєР°СЂС‚С‹ РїРѕРјРѕС‰Рё РЅР° РґРѕСЂРѕРіР°С… Рё СЃРµСЂС‚РёС„РёРєР°С‚С‹ РёР· Р°РІС‚РѕСЃР°Р»РѕРЅР°?",
    a: "Р”Р°. РђРІС‚РѕСЃР°Р»РѕРЅС‹ Рё Р±Р°РЅРєРё С‡Р°СЃС‚Рѕ РІРєР»СЋС‡Р°СЋС‚ РІ С‚РµР»Рѕ РєСЂРµРґРёС‚Р° РєР°СЂС‚С‹ С‚РµС…РїРѕРјРѕС‰Рё, РЅРµР·Р°РІРёСЃРёРјС‹Рµ РіР°СЂР°РЅС‚РёРё Рё СЋСЂРёРґРёС‡РµСЃРєРёРµ СЃРµСЂС‚РёС„РёРєР°С‚С‹ РЅР° 100вЂ“300 С‚С‹СЃ. в‚Ѕ. РћРЅРё РІРѕР·РІСЂР°С‰Р°СЋС‚СЃСЏ РІ РґРѕСЃСѓРґРµР±РЅРѕРј РїРѕСЂСЏРґРєРµ Р±РµР· РїРѕРІС‹С€РµРЅРёСЏ РїСЂРѕС†РµРЅС‚РЅРѕР№ СЃС‚Р°РІРєРё РїРѕ РєСЂРµРґРёС‚Сѓ.",
  },
  {
    q: "Р‘РµР·РѕРїР°СЃРЅРѕ Р»Рё Р·Р°РіСЂСѓР¶Р°С‚СЊ РєСЂРµРґРёС‚РЅС‹Р№ РґРѕРіРѕРІРѕСЂ Рё Р»РёС‡РЅС‹Рµ РґР°РЅРЅС‹Рµ РЅР° СЃР°Р№С‚?",
    a: "Р”Р°. РџРµСЂРµРґР°С‡Р° С„Р°Р№Р»РѕРІ РёРґС‘С‚ РїРѕ Р·Р°С‰РёС‰С‘РЅРЅРѕРјСѓ РїСЂРѕС‚РѕРєРѕР»Сѓ TLS, РїРµСЂСЃРѕРЅР°Р»СЊРЅС‹Рµ РґР°РЅРЅС‹Рµ РѕР±СЂР°Р±Р°С‚С‹РІР°СЋС‚СЃСЏ СЃС‚СЂРѕРіРѕ РїРѕ 152-Р¤Р— Рё РЅРµ РїРµСЂРµРґР°СЋС‚СЃСЏ С‚СЂРµС‚СЊРёРј Р»РёС†Р°Рј. Р”Р»СЏ РїРµСЂРІРёС‡РЅРѕРіРѕ СЂР°СЃС‡С‘С‚Р° РґРѕСЃС‚Р°С‚РѕС‡РЅРѕ СЃС‚СЂР°РЅРёС† СЃ СѓСЃР»РѕРІРёСЏРјРё РєСЂРµРґРёС‚Р° Рё РїРµСЂРµС‡РЅРµРј РїРѕРґРєР»СЋС‡С‘РЅРЅС‹С… СѓСЃР»СѓРі.",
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
      "РєР°СЂС‚ С‚РµС…РїРѕРјРѕС‰Рё",
      "РЅРµР·Р°РІРёСЃРёРјС‹Рµ РіР°СЂР°РЅС‚РёРё",
      "СЃРµСЂРІРёСЃРЅС‹Рµ РїР°РєРµС‚С‹",
    ];
    // Final phrase typed on the second line, right after the trailing comma drops.
    const FINAL_PHRASE = "Рё РґСЂСѓРіРёРµ РґРѕРїСѓСЃР»СѓРіРё";
    // Per-character timings (ms) for typing and erasing.
    const TYPE_SPEED = 16;
    const ERASE_SPEED = 10;
    // Pause after a fully typed option before it is erased (1s so the
    // visitor has time to read each rotating option comfortably).
    const OPTION_PAUSE = 1000;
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
      // "Р’РµСЂРЅРёС‚Рµ РґРѕ 18% РѕС‚ СЃСѓРјРјС‹ РєСЂРµРґРёС‚Р° Р·Р° РЅР°РІСЏР·Р°РЅРЅС‹Рµ СЃС‚СЂР°С…РѕРІРєРё Рё РґСЂСѓРіРёРµ РґРѕРїСѓСЃР»СѓРіРё".
      if (cancelled) return;
      setCommaTyped(false);
      await wait(ERASE_SPEED);
      await typeLine2(FINAL_PHRASE);
      if (cancelled) return;

      // Hide the blinking caret once the final phrase is fully typed.
      setShowCursor(false);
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

  return (
    <div className="bg-[#F4F7FB] text-slate-900 min-h-screen font-sans">
      {/* Session probe overlay: shown briefly to avoid flashing the landing
          page for a visitor who already has a valid token. */}
      {checkingSession && (
        <div className="fixed inset-0 z-50 bg-[#F4F7FB] flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8]" />
          <p className="text-sm font-medium text-slate-500">
            РџРµСЂРµС…РѕРґРёРј РІ РІР°С€ РєР°Р±РёРЅРµС‚вЂ¦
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
            <a href="#how-it-works" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">РљР°Рє СЌС‚Рѕ СЂР°Р±РѕС‚Р°РµС‚</a>
            <a href="#cases" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">РљРµР№СЃС‹</a>
            <a href="#faq" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Р’РѕРїСЂРѕСЃС‹</a>
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/lk" className="bg-primary/5 hover:bg-primary/10 text-primary text-sm font-semibold px-5 py-2.5 rounded-full border border-primary/10 transition-all">
              Р›РёС‡РЅС‹Р№ РєР°Р±РёРЅРµС‚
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
                353-Р¤Р— вЂў Р”РµР№СЃС‚РІСѓСЋС‰РёРµ Рё Р·Р°РєСЂС‹С‚С‹Рµ РєСЂРµРґРёС‚С‹
              </button>
              {/* Clickable law badge opening the 152-FZ reference modal */}
              <button
                type="button"
                onClick={() => setActiveLawModal("152")}
                className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 rounded-full px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold text-[rgb(6,25,69)] cursor-pointer hover:bg-blue-100/80 hover:border-blue-300 transition mb-1"
              >
                <FileLock2 className="w-4 h-4 text-[#1D4ED8]" />
                Р Р°Р±РѕС‚Р°РµРј РІ СЃРѕРѕС‚РІРµС‚СЃС‚РІРёРё СЃ 152-Р¤Р—
              </button>
            </div>

            <h1 className="text-[30px] min-h-[168px] sm:min-h-[136px] leading-[1.28] sm:leading-[1.24] sm:text-4xl lg:text-[42px] font-black tracking-tight text-[rgb(6,25,69)] mt-3.5 sm:mt-4">
              {/* SEO copy: crawlers read the complete headline straight from the
                  static HTML, before any client-side typewriter work begins. */}
              <span className="sr-only">
                Р’РµСЂРЅРёС‚Рµ РґРѕ 18% РѕС‚ СЃСѓРјРјС‹ РєСЂРµРґРёС‚Р° Р·Р° РЅР°РІСЏР·Р°РЅРЅС‹Рµ СЃС‚СЂР°С…РѕРІРєРё Рё РґСЂСѓРіРёРµ РґРѕРїСѓСЃР»СѓРіРё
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
                      {/* "РґРѕ " stays in the regular weight. */}
                      {"РґРѕ ".slice(0, Math.max(0, Math.min(typedCount - HEADING_MID_START, 3)))}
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
              РЈР·РЅР°Р№С‚Рµ РїСЂРµРґРІР°СЂРёС‚РµР»СЊРЅСѓСЋ СЃСѓРјРјСѓ Р·Р° 30 СЃРµРєСѓРЅРґ. РџРѕРґСЂРѕР±РЅС‹Р№ Р°СѓРґРёС‚ РґРѕРіРѕРІРѕСЂР° Рё РїР»Р°РЅ РІРѕР·РІСЂР°С‚Р° РїРѕРґРіРѕС‚РѕРІРёРј Р·Р° 15 РјРёРЅСѓС‚ вЂ” РѕРїР»Р°С‚Р° РєРѕРјРёСЃСЃРёРё С‚РѕР»СЊРєРѕ РїРѕСЃР»Рµ Р·Р°С‡РёСЃР»РµРЅРёСЏ РґРµРЅРµРі РЅР° РєР°СЂС‚Сѓ.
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
                className="anim-teal-card border border-[#6ee7b7]/30 shadow-sm rounded-2xl p-5"
              >
                <div className="flex items-center gap-2.5 mb-3">
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#10B981]" />
                  </span>
                  <span className="text-sm font-semibold text-[rgb(6,25,69)]">
                    Р’С‹РїР»Р°С‡РµРЅРѕ РєР»РёРµРЅС‚Р°Рј Р·Р° РїРѕСЃР»РµРґРЅРёРµ 7 РґРЅРµР№: 725 000 в‚Ѕ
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
                    РЎРјРѕС‚СЂРµС‚СЊ СЂРµР°Р»СЊРЅС‹Рµ РєРµР№СЃС‹ Рё С‡РµРєРё в†“
                  </a>
                </div>
              </div>
            </div>

            {/* Block 4: three advantage cards вЂ” tight vertical rhythm on mobile */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
              <div data-anim-card data-stagger-index={0} className="bg-white border border-slate-100 shadow-sm rounded-2xl p-5 h-full flex flex-col">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-primary flex items-center justify-center mb-3 overflow-hidden">
                  <ShieldCheck className="anim-shield w-5 h-5" />
                </div>
                <div className="text-[rgb(6,25,69)] font-bold text-lg mb-1">Р Р°Р±РѕС‚Р°РµРј РїРѕ 353-Р¤Р—</div>
                <div className="text-sm text-slate-600 leading-relaxed">РћС„РёС†РёР°Р»СЊРЅРѕРµ РґРѕСЃСѓРґРµР±РЅРѕРµ РІР·С‹СЃРєР°РЅРёРµ СѓСЃР»СѓРі</div>
              </div>
              <div data-anim-card data-stagger-index={1} className="bg-white border border-slate-100 shadow-sm rounded-2xl p-5 h-full flex flex-col">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-primary flex items-center justify-center mb-3 overflow-hidden">
                  <Compass className="anim-compass w-5 h-5" />
                </div>
                <div className="text-[rgb(6,25,69)] font-bold text-lg mb-1">РљРѕРЅС‚СЂРѕР»СЊ РєР°Р¶РґРѕРіРѕ С€Р°РіР°</div>
                <div className="text-sm text-slate-600 leading-relaxed">Р’С‹ СЃР°РјРё СѓРїСЂР°РІР»СЏРµС‚Рµ РїСЂРѕС†РµСЃСЃРѕРј РѕС‚РїСЂР°РІРєРё РїРёСЃРµРј</div>
              </div>
              <div data-anim-card data-stagger-index={2} className="bg-white border border-slate-100 shadow-sm rounded-2xl p-5 h-full flex flex-col">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-primary flex items-center justify-center mb-3 overflow-hidden">
                  <Coins className="anim-coin w-5 h-5" />
                </div>
                <div className="text-[rgb(6,25,69)] font-bold text-lg mb-1">РџРѕСЃС‚РѕРїР»Р°С‚Р° 0 в‚Ѕ</div>
                <div className="text-sm text-slate-600 leading-relaxed">РљРѕРјРёСЃСЃРёСЏ С‚РѕР»СЊРєРѕ Р·Р° СЂРµР·СѓР»СЊС‚Р°С‚</div>
              </div>
            </div>

            {/* Block 5: compact social proof plate вЂ” desktop only, keeps bottom alignment with the calculator */}
            <div className="hidden lg:flex items-center gap-2.5 bg-blue-50/60 border border-blue-100 rounded-2xl px-4 py-3 text-sm text-slate-700">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
              <span className="font-medium">РЎСЂРµРґРЅРёР№ РІРѕР·РІСЂР°С‚ РєР»РёРµРЅС‚РѕРІ вЂ” 164 000 в‚Ѕ вЂў РЎСЂРѕРє РѕС‚ 10 РґРЅРµР№</span>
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
            РљР°РєРёРµ РїРµСЂРµРїР»Р°С‚С‹ РјС‹ РІРѕР·РІСЂР°С‰Р°РµРј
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
        <div data-anim-card data-stagger-index={0} className="anim-teal-card border mt-5 sm:mt-6 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="anim-teal-icon w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
            <Gavel className="anim-gavel w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[rgb(6,25,69)] mb-2">
              Р Р°Р±РѕС‚Р°РµРј РґР°Р¶Рµ РїРѕСЃР»Рµ Р±Р°РЅРєСЂРѕС‚СЃС‚РІР° Рё РїСЂРё РїСЂРѕСЃСЂРѕС‡РєР°С…
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              РџСЂРѕС€РµРґС€Р°СЏ РїСЂРѕС†РµРґСѓСЂР° Р±Р°РЅРєСЂРѕС‚СЃС‚РІР° (127-Р¤Р—), Р·Р°РєСЂС‹С‚С‹Р№ РєСЂРµРґРёС‚ РёР»Рё РЅР°Р»РёС‡РёРµ РїСЂРѕСЃСЂРѕС‡РµРє РЅРµ Р»РёС€Р°СЋС‚ РІР°СЃ РїСЂР°РІР° РІРµСЂРЅСѓС‚СЊ РЅРµР·Р°РєРѕРЅРЅРѕ РЅР°РІСЏР·Р°РЅРЅС‹Рµ СЃС‚СЂР°С…РѕРІРєРё Рё СЃРµСЂС‚РёС„РёРєР°С‚С‹ РІ РїСЂРµРґРµР»Р°С… 3 Р»РµС‚.
            </p>
          </div>
        </div>
      </section>


      {/* Steps Section */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 border-t border-slate-200/50">
        <div data-anim-card className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold tracking-tight text-[rgb(6,25,69)] sm:text-4xl">
            РЎРґРµР»Р°РµРј РІСЃС‘ РїРѕ С€Р°РіР°Рј
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            РџСЂРѕС†РµСЃСЃ РїРѕР»РЅРѕСЃС‚СЊСЋ РїСЂРѕР·СЂР°С‡РµРЅ, Р°РІС‚РѕРјР°С‚РёР·РёСЂРѕРІР°РЅ Рё СЂР°Р·СЂР°Р±РѕС‚Р°РЅ РЅР°С€РёРјРё СЋСЂРёСЃС‚Р°РјРё-РїСЂР°РєС‚РёРєР°РјРё
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {[
            { step: "01", icon: CalculatorIcon, title: "Р­РєСЃРїСЂРµСЃСЃ-Р°СѓРґРёС‚ РЅР° СЃР°Р№С‚Рµ", text: "РЈРєР°Р¶РёС‚Рµ РїР°СЂР°РјРµС‚СЂС‹ РєСЂРµРґРёС‚Р° РёР»Рё Р·Р°РіСЂСѓР·РёС‚Рµ С„РѕС‚Рѕ РґРѕРіРѕРІРѕСЂР°, С‡С‚РѕР±С‹ СЃСЂР°Р·Сѓ РѕС†РµРЅРёС‚СЊ РїРѕС‚РµРЅС†РёР°Р» РІРѕР·РІСЂР°С‚Р°." },
            { step: "02", icon: FileSearch, title: "РђРЅР°Р»РёР· РґРѕРіРѕРІРѕСЂР° Рё С‡Р°С‚ СЃ РјРµРЅРµРґР¶РµСЂРѕРј", text: "РџРµСЂРµР№РґРёС‚Рµ РІ Р›РёС‡РЅС‹Р№ РєР°Р±РёРЅРµС‚ РёР»Рё Telegram: Р·Р°РіСЂСѓР·РёС‚Рµ СЃС‚СЂР°РЅРёС†С‹ РґРѕРіРѕРІРѕСЂР°, Р° СЌРєСЃРїРµСЂС‚ РїСЂРѕРІРµСЂРёС‚ СѓСЃР»РѕРІРёСЏ Рё РґР°СЃС‚ С‚РѕС‡РЅС‹Р№ СЂР°СЃС‡С‘С‚." },
            { step: "03", icon: Scale, title: "РЎС‚СЂР°С‚РµРіРёСЏ Рё С„РѕСЂРјРёСЂРѕРІР°РЅРёРµ РґРѕРєСѓРјРµРЅС‚РѕРІ", text: "РќР°С€Рё СЋСЂРёСЃС‚С‹ РІС‹СЃС‚СЂР°РёРІР°СЋС‚ РёРЅРґРёРІРёРґСѓР°Р»СЊРЅСѓСЋ С‚Р°РєС‚РёРєСѓ РїРѕРґ РІР°С€ Р±Р°РЅРє Рё РїРѕСЌС‚Р°РїРЅРѕ РіРѕС‚РѕРІСЏС‚ РІС‹РІРµСЂРµРЅРЅС‹Рµ РґРѕРєСѓРјРµРЅС‚С‹ РЅР° РєР°Р¶РґС‹Р№ РѕС‚РІРµС‚ РєСЂРµРґРёС‚РѕСЂР°." },
            { step: "04", icon: BadgeCheck, title: "Р—Р°РєРѕРЅРЅРѕРµ СЂРµС€РµРЅРёРµ Рё РґРµРЅСЊРіРё РЅР° РєР°СЂС‚Рµ", text: "Р”РѕРІРѕРґРёРј РїРµСЂРµРїРёСЃРєСѓ РґРѕ РѕС„РёС†РёР°Р»СЊРЅРѕРіРѕ СЂРµС€РµРЅРёСЏ, РїРѕСЃР»Рµ С‡РµРіРѕ Р±Р°РЅРє РїРµСЂРµРІРѕРґРёС‚ СЃСЂРµРґСЃС‚РІР° РЅР° РІР°С€Рё СЂРµРєРІРёР·РёС‚С‹." }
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
                    ? "anim-teal-card"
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
            РџРѕС‡РµРјСѓ РїС‹С‚Р°СЏСЃСЊ РІРµСЂРЅСѓС‚СЊ Р·Р°РєРѕРЅРЅС‹Р№ РїСЂРѕС†РµРЅС‚ Р±РѕР»СЊС€РёРЅСЃС‚РІРѕ Р»СЋРґРµР№ СЃРґР°СЋС‚СЃСЏ вЂ” Р° РЅР°С€Рё РєР»РёРµРЅС‚С‹ РїРѕР»СѓС‡Р°СЋС‚ РґРµРЅСЊРіРё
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
                  Р‘РѕР»РµРµ 80% СЃР°РјРѕСЃС‚РѕСЏС‚РµР»СЊРЅС‹С… РїРѕРїС‹С‚РѕРє РІРµСЂРЅСѓС‚СЊ СЃСЂРµРґСЃС‚РІР° Р·Р°РєР°РЅС‡РёРІР°СЋС‚СЃСЏ РѕС‚РєР°Р·РѕРј, РїРѕС‚РѕРјСѓ С‡С‚Рѕ Р±Р°РЅРєРё Рё СЃС‚СЂР°С…РѕРІС‹Рµ РёСЃРїРѕР»СЊР·СѓСЋС‚ С€С‚Р°С‚ РїСЂРѕС„РёР»СЊРЅС‹С… СЋСЂРёСЃС‚РѕРІ Рё СЃР»РѕР¶РЅС‹Рµ С„РѕСЂРјСѓР»РёСЂРѕРІРєРё РґРѕРіРѕРІРѕСЂРѕРІ.
                </span>
              </div>
              {/* Transparent block without a card background or border */}
              <div data-anim-card className="flex items-start gap-3.5 px-1 py-1 text-slate-600 text-base sm:text-[18px] leading-[1.6]">
                <Scale className="anim-scales w-5 h-5 text-slate-400 shrink-0 mt-1.5" />
                <span>
                  Р РµС€Р°СЋС‚ РЅРµ РѕР±С‰РёРµ СЃРѕРІРµС‚С‹ РёР· РёРЅС‚РµСЂРЅРµС‚Р°, Р° СѓР·РєРѕРїСЂРѕС„РёР»СЊРЅС‹Р№ РѕРїС‹С‚, Р·РЅР°РЅРёРµ РїСЂР°РєС‚РёРєРё РїРѕ 353-Р¤Р— Рё С‚РѕС‡РЅС‹Рµ СЋСЂРёРґРёС‡РµСЃРєРёРµ С„РѕСЂРјСѓР»РёСЂРѕРІРєРё. РРјРµРЅРЅРѕ РЅР° СЌС‚РѕРј СЌС‚Р°РїРµ Р±РѕР»СЊС€РёРЅСЃС‚РІРѕ Р·Р°С‘РјС‰РёРєРѕРІ СЃРґР°С‘С‚СЃСЏ вЂ” Рё С‚РµСЂСЏРµС‚ РґРµРЅСЊРіРё, РєРѕС‚РѕСЂС‹Рµ РјРѕРіР»Рѕ РІРµСЂРЅСѓС‚СЊ.
                </span>
              </div>
            </div>
            {/* Soft aqua card highlighting the dedicated in-house legal team */}
            <div data-anim-card data-stagger-index={0} className="anim-teal-card border mt-6 lg:mt-8 flex items-start gap-3.5 rounded-2xl p-4 sm:p-5 text-slate-800 font-medium text-base sm:text-[18px] leading-[1.6]">
              <ShieldCheck className="anim-shield anim-cyan-text-icon w-5 h-5 shrink-0 mt-1.5" />
              <span>
                Р’ РЅР°С€РµР№ РєРѕРјР°РЅРґРµ СЂР°Р±РѕС‚Р°СЋС‚ СЃРїРµС†РёР°Р»РёР·РёСЂРѕРІР°РЅРЅС‹Рµ СЋСЂРёСЃС‚С‹ РїРѕ СЂР°Р±РѕС‚Рµ СЃ Р±Р°РЅРєР°РјРё Рё СЃС‚СЂР°С…РѕРІС‹РјРё, РєРѕС‚РѕСЂС‹Рµ РІРµРґСѓС‚ РґРµР»Рѕ РЅР° РєР°Р¶РґРѕРј СЌС‚Р°РїРµ РґРѕ СЂРµР°Р»СЊРЅРѕРіРѕ Р·Р°С‡РёСЃР»РµРЅРёСЏ СЃСЂРµРґСЃС‚РІ.
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 mt-8 lg:mt-0">
            {/* Mobile-only subheading introducing the four cards on small screens. */}
            <p data-anim-card className="block lg:hidden text-center text-2xl sm:text-3xl font-extrabold text-[rgb(6,25,69)] leading-tight mb-5">
              РљР°Рє РјС‹ РґРѕРІРѕРґРёРј РґРµР»Рѕ РґРѕ РІС‹РїР»Р°С‚С‹
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { icon: FileWarning, title: "РЁР°Р±Р»РѕРЅРЅС‹Р№ РѕС‚РєР°Р·", text: "Р‘Р°РЅРє СЂР°СЃСЃС‡РёС‚С‹РІР°РµС‚, С‡С‚Рѕ РїРѕСЃР»Рµ РѕС‚РїРёСЃРєРё РІС‹ СЃРґР°РґРёС‚РµСЃСЊ. Р­С‚Рѕ С‚РѕР»СЊРєРѕ РЅР°С‡Р°Р»Рѕ.", anim: "anim-reject" },
                { icon: Repeat, title: "РџРѕРІС‚РѕСЂРЅРѕРµ РѕР±СЂР°С‰РµРЅРёРµ", text: "Р“РѕС‚РѕРІРёРј Р°РїРµР»Р»СЏС†РёСЋ СЃ РїСЂР°РІРѕРІС‹Рј РѕР±РѕСЃРЅРѕРІР°РЅРёРµРј Рё СЂР°СЃС‡С‘С‚РѕРј СЃСѓРјРјС‹.", anim: "anim-cycle" },
                { icon: Gavel, title: "Р”РѕСЃСѓРґРµР±РЅР°СЏ РїСЂРµС‚РµРЅР·РёСЏ", text: "РЎРѕСЃС‚Р°РІР»СЏРµРј СЋСЂРёРґРёС‡РµСЃРєРё РіСЂР°РјРѕС‚РЅС‹Рµ С‚СЂРµР±РѕРІР°РЅРёСЏ РїРѕ 353-Р¤Р—, РєРѕС‚РѕСЂС‹Рµ РЅРµР»СЊР·СЏ РїСЂРѕРёРіРЅРѕСЂРёСЂРѕРІР°С‚СЊ.", anim: "anim-scales" },
                { icon: Landmark, title: "Р–Р°Р»РѕР±Р° С„РёРЅСѓРїРѕР»РЅРѕРјРѕС‡РµРЅРЅРѕРјСѓ", text: "РџРѕРґРєР»СЋС‡Р°РµРј С„РёРЅР°РЅСЃРѕРІРѕРіРѕ СѓРїРѕР»РЅРѕРјРѕС‡РµРЅРЅРѕРіРѕ, РєРѕРіРґР° Р±Р°РЅРє СѓРїРѕСЂСЃС‚РІСѓРµС‚. Р”РѕР±РёРІР°РµРјСЃСЏ РІРѕР·РІСЂР°С‚Р° СЃСЂРµРґСЃС‚РІ.", anim: "anim-win" },
              ].map(({ icon: Icon, title, text, anim }, idx) => (
                <div
                  data-anim-card
                  data-stagger-index={idx}
                  key={idx}
                  className={`rounded-2xl border p-5 flex flex-col justify-start ${
                    idx === 3
                      ? "anim-teal-card"
                      : "border-white bg-white/85 shadow-[0_4px_20px_rgba(15,23,42,0.03)]"
                  }`}
                >
                  {/* First card uses a rose document icon, the aqua card uses the H184 icon, the rest the blue primary accent */}
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3.5 overflow-hidden ${
                      idx === 0
                        ? "bg-rose-50 text-rose-500"
                        : idx === 3
                        ? "anim-teal-icon"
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
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">РџРѕР»СѓС‡РёС‚Рµ РїРѕРґСЂРѕР±РЅС‹Р№ Р°СѓРґРёС‚ РІР°С€РµРіРѕ РєСЂРµРґРёС‚Р° Р·Р° 15 РјРёРЅ</h3>
            <p className="text-blue-100 text-sm sm:text-base leading-relaxed">Р—Р°РіСЂСѓР·РёС‚Рµ СЃС‚СЂР°РЅРёС†С‹ РґРѕРіРѕРІРѕСЂР°, Рё РЅР°С€Рё СЃРїРµС†РёР°Р»РёСЃС‚С‹ СЂР°СЃСЃС‡РёС‚Р°СЋС‚ СЂРµР°Р»СЊРЅСѓСЋ СЃСѓРјРјСѓ РІРѕР·РІСЂР°С‚Р° Рё СЃРѕСЃС‚Р°РІСЏС‚ РїРѕС€Р°РіРѕРІС‹Р№ РїР»Р°РЅ РґРµР№СЃС‚РІРёР№.</p>
          </div>
          <button
            type="button"
            onClick={openPhotoAudit}
            className="bg-white text-primary hover:bg-blue-50 font-bold px-8 py-4 rounded-xl shadow-md transition-all shrink-0"
          >
            Р—Р°РіСЂСѓР·РёС‚СЊ РґРѕРіРѕРІРѕСЂ
          </button>
        </div>
      </section>

      {/* Cases Section */}
      <section id="cases" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold tracking-tight text-[rgb(6,25,69)] sm:text-4xl">
            Р РµР°Р»СЊРЅС‹Рµ РІРѕР·РІСЂР°С‚С‹ РєР»РёРµРЅС‚РѕРІ
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Р РµР°Р»СЊРЅС‹Рµ СЂРµР·СѓР»СЊС‚Р°С‚С‹ СЂР°Р±РѕС‚С‹ РЅР°С€РµР№ СЃРёСЃС‚РµРјС‹ Р·Р° РїРѕСЃР»РµРґРЅРёР№ РјРµСЃСЏС†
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
                  <Clock className="w-3.5 h-3.5" /> РЎСЂРѕРє РІРѕР·РІСЂР°С‚Р°: {item.days}
                </span>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary group-hover:gap-2 transition-all">
                  РСЃС‚РѕСЂРёСЏ <ArrowRight className="w-4 h-4" />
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
            Р§Р°СЃС‚С‹Рµ РІРѕРїСЂРѕСЃС‹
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
                РЎРµСЂРІРёСЃ СЋСЂРёРґРёС‡РµСЃРєРѕР№ Рё РёРЅС„РѕСЂРјР°С†РёРѕРЅРЅРѕ-Р°РЅР°Р»РёС‚РёС‡РµСЃРєРѕР№ РїРѕРјРѕС‰Рё РїРѕ РІРѕР·РІСЂР°С‚Сѓ РЅР°РІСЏР·Р°РЅРЅС‹С… СЃС‚СЂР°С…РѕРІРѕРє Рё РґРѕРїРѕР»РЅРёС‚РµР»СЊРЅС‹С… СѓСЃР»СѓРі РїРѕ РєСЂРµРґРёС‚Р°Рј.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveLawModal("353")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 bg-slate-800 border border-slate-700 rounded-full px-3 py-1 cursor-pointer hover:border-blue-400 hover:bg-white/10 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  353-Р¤Р—
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLawModal("152")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 bg-slate-800 border border-slate-700 rounded-full px-3 py-1 cursor-pointer hover:border-blue-400 hover:bg-white/10 transition"
                >
                  <FileLock2 className="w-3.5 h-3.5 text-emerald-400" />
                  152-Р¤Р—
                </button>
              </div>
            </div>

            {/* Column 2: navigation */}
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">РќР°РІРёРіР°С†РёСЏ</h3>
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
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">РџСЂР°РєС‚РёРєР° РІРѕР·РІСЂР°С‚РѕРІ</h3>
              <ul className="space-y-3 text-sm">
                {CASES.map((item) => (
                  <li key={item.slug}>
                    <Link href={`/cases/${item.slug}`} className="text-slate-400 hover:text-white transition-colors">
                      {item.bank} вЂў {item.creditType}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: legal documents and support */}
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Р”РѕРєСѓРјРµРЅС‚С‹ Рё СЃРІСЏР·СЊ</h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <Link href="/offer" className="text-slate-400 hover:text-white transition-colors">
                    РџСѓР±Р»РёС‡РЅР°СЏ РѕС„РµСЂС‚Р°
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="text-slate-400 hover:text-white transition-colors">
                    РџРѕР»РёС‚РёРєР° РєРѕРЅС„РёРґРµРЅС†РёР°Р»СЊРЅРѕСЃС‚Рё (152-Р¤Р—)
                  </Link>
                </li>
                <li>
                  <a
                    href="https://t.me/vernicredit_support"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
                  >
                    Р§Р°С‚ СЃ РјРµРЅРµРґР¶РµСЂРѕРј РІ Telegram
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom legal bar */}
          <div className="mt-12 pt-8 border-t border-slate-800 space-y-4">
            <p className="text-xs text-slate-500 leading-relaxed">
              В© 2026 Vernicredit. Р’СЃРµ РїСЂР°РІР° Р·Р°С‰РёС‰РµРЅС‹. РЎРµСЂРІРёСЃ РѕРєР°Р·С‹РІР°РµС‚ РёРЅС„РѕСЂРјР°С†РёРѕРЅРЅРѕ-Р°РЅР°Р»РёС‚РёС‡РµСЃРєРёРµ СѓСЃР»СѓРіРё РІ СЂР°РјРєР°С… Р¤РµРґРµСЂР°Р»СЊРЅРѕРіРѕ Р·Р°РєРѕРЅР° в„– 353-Р¤Р— В«Рћ РїРѕС‚СЂРµР±РёС‚РµР»СЊСЃРєРѕРј РєСЂРµРґРёС‚Рµ (Р·Р°Р№РјРµ)В». РњС‹ РЅРµ СЏРІР»СЏРµРјСЃСЏ Р±Р°РЅРєРѕРј РёР»Рё СЃС‚СЂР°С…РѕРІРѕР№ РєРѕРјРїР°РЅРёРµР№ Рё РЅРµ РїСЂРёРЅРёРјР°РµРј РєСЂРµРґРёС‚РЅС‹С… СЂРµС€РµРЅРёР№. Р РµР·СѓР»СЊС‚Р°С‚ РІРѕР·РІСЂР°С‚Р° Р·Р°РІРёСЃРёС‚ РѕС‚ СѓСЃР»РѕРІРёР№ РєРѕРЅРєСЂРµС‚РЅРѕРіРѕ РґРѕРіРѕРІРѕСЂР°.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
              <p className="leading-relaxed">
                РРџ <span className="text-slate-400">[РЈРєР°Р·Р°С‚СЊ Р¤РРћ]</span> вЂў РРќРќ <span className="text-slate-400">[РЈРєР°Р·Р°С‚СЊ РРќРќ]</span> вЂў РћР“Р РќРРџ <span className="text-slate-400">[РЈРєР°Р·Р°С‚СЊ РћР“Р РќРРџ]</span>
              </p>
              <p className="text-slate-600">Р РµРєРІРёР·РёС‚С‹ Р·Р°РїРѕР»РЅСЏСЋС‚СЃСЏ РїРµСЂРµРґ РїСѓР±Р»РёС‡РЅС‹Рј Р·Р°РїСѓСЃРєРѕРј СЃРµСЂРІРёСЃР°.</p>
            </div>
          </div>
        </div>
      </footer>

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
                <span className="bg-[#10B981]/15 text-[#10B981] w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
                  {activeLawModal === "353" ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : (
                    <FileLock2 className="w-5 h-5" />
                  )}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-[rgb(6,25,69)] leading-snug">
                  {activeLawModal === "353"
                    ? "Р¤РµРґРµСЂР°Р»СЊРЅС‹Р№ Р·Р°РєРѕРЅ в„– 353-Р¤Р— В«Рћ РїРѕС‚СЂРµР±РёС‚РµР»СЊСЃРєРѕРј РєСЂРµРґРёС‚Рµ (Р·Р°Р№РјРµ)В»"
                    : "Р¤РµРґРµСЂР°Р»СЊРЅС‹Р№ Р·Р°РєРѕРЅ в„– 152-Р¤Р— В«Рћ РїРµСЂСЃРѕРЅР°Р»СЊРЅС‹С… РґР°РЅРЅС‹С…В»"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveLawModal(null)}
                aria-label="Р—Р°РєСЂС‹С‚СЊ"
                className="text-slate-400 hover:text-slate-700 transition shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 text-sm text-slate-600 leading-relaxed">
              {activeLawModal === "353" ? (
                <>
                  <p>
                    <span className="font-semibold text-slate-800">РЎС‚. 7</span> вЂ” Р·Р°РїСЂРµС‰РµРЅРѕ
                    РѕР±СѓСЃР»РѕРІР»РёРІР°С‚СЊ РІС‹РґР°С‡Сѓ РїРѕС‚СЂРµР±РёС‚РµР»СЊСЃРєРѕРіРѕ РєСЂРµРґРёС‚Р° (Р·Р°Р№РјР°) РѕР±СЏР·Р°С‚РµР»СЊРЅС‹Рј
                    РїСЂРёРѕР±СЂРµС‚РµРЅРёРµРј РїР»Р°С‚РЅС‹С… РґРѕРїРѕР»РЅРёС‚РµР»СЊРЅС‹С… СѓСЃР»СѓРі (СЃС‚СЂР°С…РѕРІР°РЅРёРµ, СЃРµСЂРІРёСЃРЅС‹Рµ
                    РєР°СЂС‚С‹, СЋСЂРёРґРёС‡РµСЃРєРёРµ СЃРµСЂС‚РёС„РёРєР°С‚С‹). Р—Р°С‘РјС‰РёРє РІРїСЂР°РІРµ РѕС‚РєР°Р·Р°С‚СЊСЃСЏ РѕС‚ С‚Р°РєРёС…
                    СѓСЃР»СѓРі Рё РїРѕС‚СЂРµР±РѕРІР°С‚СЊ РІРѕР·РІСЂР°С‚Р° СѓРїР»Р°С‡РµРЅРЅС‹С… СЃСЂРµРґСЃС‚РІ.
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">РЎС‚. 7, С‡. 2.7</span> вЂ”
                    РІ С‚РµС‡РµРЅРёРµ 30 РєР°Р»РµРЅРґР°СЂРЅС‹С… РґРЅРµР№ СЃ РґР°С‚С‹ Р·Р°РєР»СЋС‡РµРЅРёСЏ РґРѕРіРѕРІРѕСЂР°
                    (В«РїРµСЂРёРѕРґ РѕС…Р»Р°Р¶РґРµРЅРёСЏВ») Р·Р°С‘РјС‰РёРє РІРїСЂР°РІРµ РѕС‚РєР°Р·Р°С‚СЊСЃСЏ РѕС‚ РЅР°РІСЏР·Р°РЅРЅРѕР№
                    СЃС‚СЂР°С…РѕРІРєРё Рё РґРѕРїСѓСЃР»СѓРі СЃ РІРѕР·РІСЂР°С‚РѕРј 100% СѓРїР»Р°С‡РµРЅРЅРѕР№ СЃСѓРјРјС‹.
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">РЎС‚. 11</span> вЂ” РїСЂРё
                    РґРѕСЃСЂРѕС‡РЅРѕРј РїРѕРіР°С€РµРЅРёРё РєСЂРµРґРёС‚Р° Р·Р°С‘РјС‰РёРє РІРїСЂР°РІРµ РІРµСЂРЅСѓС‚СЊ С‡Р°СЃС‚СЊ СЃС‚СЂР°С…РѕРІРѕР№
                    РїСЂРµРјРёРё РїСЂРѕРїРѕСЂС†РёРѕРЅР°Р»СЊРЅРѕ РЅРµРёСЃРїРѕР»СЊР·РѕРІР°РЅРЅРѕРјСѓ СЃСЂРѕРєСѓ СЃС‚СЂР°С…РѕРІР°РЅРёСЏ.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <span className="font-semibold text-slate-800">РЎС‚. 6</span> вЂ” РѕР±СЂР°Р±РѕС‚РєР°
                    РїРµСЂСЃРѕРЅР°Р»СЊРЅС‹С… РґР°РЅРЅС‹С… РґРѕРїСѓСЃРєР°РµС‚СЃСЏ РёСЃРєР»СЋС‡РёС‚РµР»СЊРЅРѕ СЃ СЃРѕРіР»Р°СЃРёСЏ СЃСѓР±СЉРµРєС‚Р° Рё
                    С‚РѕР»СЊРєРѕ РІ С†РµР»СЏС…, РґР»СЏ РєРѕС‚РѕСЂС‹С… РѕРЅРё РїСЂРµРґРѕСЃС‚Р°РІР»РµРЅС‹, вЂ” РІ РЅР°С€РµРј СЃР»СѓС‡Р°Рµ РґР»СЏ
                    РїСЂРѕРІРµРґРµРЅРёСЏ Р°СѓРґРёС‚Р° РєСЂРµРґРёС‚РЅРѕРіРѕ РґРѕРіРѕРІРѕСЂР°.
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">РЎС‚. 9</span> вЂ” СЃРѕРіР»Р°СЃРёРµ
                    РЅР° РѕР±СЂР°Р±РѕС‚РєСѓ РїРµСЂСЃРѕРЅР°Р»СЊРЅС‹С… РґР°РЅРЅС‹С… РґРѕР»Р¶РЅРѕ Р±С‹С‚СЊ РєРѕРЅРєСЂРµС‚РЅС‹Рј,
                    РёРЅС„РѕСЂРјРёСЂРѕРІР°РЅРЅС‹Рј Рё СЃРѕР·РЅР°С‚РµР»СЊРЅС‹Рј; СЃСѓР±СЉРµРєС‚ РІРїСЂР°РІРµ РѕС‚РѕР·РІР°С‚СЊ РµРіРѕ РІ Р»СЋР±РѕР№
                    РјРѕРјРµРЅС‚.
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">РЎС‚. 19</span> вЂ” РѕРїРµСЂР°С‚РѕСЂ
                    РѕР±СЏР·Р°РЅ РїСЂРёРјРµРЅСЏС‚СЊ РїСЂР°РІРѕРІС‹Рµ, РѕСЂРіР°РЅРёР·Р°С†РёРѕРЅРЅС‹Рµ Рё С‚РµС…РЅРёС‡РµСЃРєРёРµ РјРµСЂС‹ Р·Р°С‰РёС‚С‹
                    РїСЂРё РїРµСЂРµРґР°С‡Рµ Рё С…СЂР°РЅРµРЅРёРё РґРѕРєСѓРјРµРЅС‚РѕРІ; РїРµСЂРµРґР°С‡Р° РїРµСЂСЃРѕРЅР°Р»СЊРЅС‹С… РґР°РЅРЅС‹С…
                    С‚СЂРµС‚СЊРёРј Р»РёС†Р°Рј Р±РµР· Р·Р°РєРѕРЅРЅС‹С… РѕСЃРЅРѕРІР°РЅРёР№ Р·Р°РїСЂРµС‰РµРЅР°.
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
                РџРѕРЅСЏС‚РЅРѕ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


