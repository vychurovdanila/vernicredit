import { Landmark } from "lucide-react";

type BankLogoProps = {
  // Bank name as stored in the cases data or selected in the Calculator.
  bank: string;
  // Sizing / spacing overrides; the badge is a square by default.
  className?: string;
};

// Bank name (as shown in the UI) -> SVG asset slug under /public/banks.
// The slugs are matched case-insensitively against a lowercased bank name.
const BANK_SLUGS: { match: string; slug: string }[] = [
  { match: "сбербанк", slug: "sberbank" },
  { match: "сбер", slug: "sberbank" },
  { match: "т-банк", slug: "tbank" },
  { match: "тбанк", slug: "tbank" },
  { match: "тинькофф", slug: "tbank" },
  { match: "втб", slug: "vtb" },
  { match: "альфа", slug: "alfabank" },
  { match: "газпромбанк", slug: "gazprombank" },
  { match: "газпром", slug: "gazprombank" },
  { match: "россельхозбанк", slug: "rshb" },
  { match: "рсхб", slug: "rshb" },
  { match: "совкомбанк", slug: "sovcombank" },
  { match: "совком", slug: "sovcombank" },
  { match: "райффайзен", slug: "raiffeisen" },
  { match: "райфайзен", slug: "raiffeisen" },
  { match: "мтс банк", slug: "mtsbank" },
  { match: "мтс", slug: "mtsbank" },
  { match: "почта банк", slug: "pochtabank" },
  { match: "почта", slug: "pochtabank" },
  { match: "отп банк", slug: "otpbank" },
  { match: "отп", slug: "otpbank" },
  { match: "уралсиб", slug: "uralsib" },
];

// Resolves a bank display name to its downloaded SVG asset slug.
function resolveBankSlug(bank: string): string | null {
  const name = bank.trim().toLowerCase();
  for (const { match, slug } of BANK_SLUGS) {
    if (name.includes(match)) return slug;
  }
  return null;
}

// Brand badge rendered next to bank names in case cards and the audit widget.
// Uses the real SVG logos downloaded into /public/banks; unknown banks
// (including "Другой банк") fall back to a neutral blue landmark badge.
export default function BankLogo({ bank, className = "w-5 h-5" }: BankLogoProps) {
  const slug = resolveBankSlug(bank);
  const base = `rounded-md inline-flex items-center justify-center shrink-0 overflow-hidden ${className}`;

  if (slug) {
    return (
      <span aria-hidden="true" className={`${base} bg-white border border-slate-200`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/banks/${slug}.svg`}
          alt=""
          width={24}
          height={24}
          className="w-[82%] h-[82%] object-contain"
          loading="lazy"
          decoding="async"
        />
      </span>
    );
  }

  // Fallback for "Другой банк" and any unknown bank name: a clean blue badge.
  return (
    <span aria-hidden="true" className={`${base} bg-blue-50 text-[#1D4ED8]`}>
      <Landmark className="w-[62%] h-[62%]" strokeWidth={2.4} />
    </span>
  );
}
