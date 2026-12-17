import { Landmark } from "lucide-react";

type BankLogoProps = {
  // Bank name as stored in the cases data or selected in the Calculator.
  bank: string;
  // Sizing / spacing overrides; the badge is a square by default.
  className?: string;
};

// Ordered keyword -> SVG file map. Matching is case-insensitive via
// name.toLowerCase().includes(...). The list MUST stay ordered from the most
// specific keywords to the most generic ones so that e.g. "россельхозбанк"
// resolves before a bare "рос" fragment could ever match "росбанк".
const BANK_FILE_MATCHERS: Array<[string[], string]> = [
  // T-Bank / Tinkoff (popular synonyms: "тинькофф", "тинек").
  [["т-банк", "тбанк", "тинькоф", "тинек", "tbank", "tinkoff", "тинь"], "tbank.svg"],
  // Rosselkhozbank (must come before the generic "рос" -> rosbank rule).
  [["россельхоз", "рсхб", "rshb"], "rshb.svg"],
  // Russian Standard Bank.
  [["русский стандарт", "рсб", "rsb"], "rsb.svg"],
  // Rosbank.
  [["росбанк", "rosbank"], "rosbank.svg"],
  // Sberbank.
  [["сбер", "sber"], "sberbank.svg"],
  // VTB.
  [["втб", "vtb"], "vtb.svg"],
  // Alfa-Bank.
  [["альфа", "alfa"], "alfabank.svg"],
  // Gazprombank.
  [["газпром", "gazprom"], "gazprombank.svg"],
  // Sovcombank.
  [["совком", "sovcom"], "sovcombank.svg"],
  // Raiffeisenbank.
  [["райффайз", "райф", "raiff"], "raiffeisen.svg"],
  // MTS Bank.
  [["мтс ", "мтс-", "мтсбанк", "mts"], "mtsbank.svg"],
  // OTP Bank.
  [["отп", "otp"], "otpbank.svg"],
  // Pochta Bank.
  [["почта", "pocht"], "pochtabank.svg"],
  // Uralsib.
  [["уралсиб", "uralsib"], "uralsib.svg"],
  // Home Credit.
  [["хоум", "home credit", "homecredit"], "homecredit.svg"],
  // Ak Bars.
  [["ак барс", "акбарс", "akbars"], "akbars.svg"],
  // BSPB (Bank Saint Petersburg).
  [["бспб", "санкт-петербург", "bspb"], "bspb.svg"],
  // Dom.RF Bank.
  [["дом.рф", "домрф", "domrf"], "domrfbank.svg"],
  // Renaissance Credit.
  [["ренессанс", "rencredit"], "rencredit.svg"],
  // UniCredit (icon unavailable upstream; keep keyword so it still falls back gracefully).
  [["юникредит", "unicredit"], "unicredit.svg"],
  // PSB (Promsvyazbank).
  [["псб", "промсвязь", "psbank"], "psbank.svg"],
  // MKB.
  [["мкб", "mkb"], "mkb.svg"],
  // Fora-Bank.
  [["фора", "fora"], "forabank.svg"],
  // Absolut Bank.
  [["абсолют", "absolut"], "absolutbank.svg"],
  // Expobank.
  [["экспо", "expobank"], "expobank.svg"],
  // Zenit.
  [["зенит", "zenit"], "zenit.svg"],
  // UBRR (Ural Bank for Reconstruction and Development).
  [["убрир", "ubrr"], "ubrr.svg"],
  // SDM-Bank.
  [["сдм", "sdm"], "sdm.svg"],
];

// Maps a free-form bank name to a downloaded SVG file path (or null when the
// bank cannot be recognized). Exported so other widgets can reuse the lookup.
export function resolveBankLogoFile(bank: string): string | null {
  const name = bank.toLowerCase();
  for (const [keywords, file] of BANK_FILE_MATCHERS) {
    if (keywords.some((kw) => name.includes(kw))) {
      return `/banks/${file}`;
    }
  }
  return null;
}

// Bank badge rendered next to bank names in case cards and the audit widget.
// When the bank is recognized it renders the real brand SVG from /public/banks;
// otherwise it falls back to a clean blue Landmark icon badge.
export default function BankLogo({ bank, className = "w-5 h-5" }: BankLogoProps) {
  const file = resolveBankLogoFile(bank);

  if (file) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={file} alt="" className={`${className} object-contain shrink-0`} />
    );
  }

  // Fallback for "Другой банк" and any unknown bank name: a clean blue badge.
  const base = `rounded-md inline-flex items-center justify-center shrink-0 overflow-hidden ${className}`;
  return (
    <span aria-hidden="true" className={`${base} bg-blue-50 text-[#1D4ED8]`}>
      <Landmark className="w-[62%] h-[62%]" strokeWidth={2.4} />
    </span>
  );
}
