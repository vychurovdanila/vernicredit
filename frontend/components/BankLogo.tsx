import { Landmark } from "lucide-react";

type BankLogoProps = {
  // Bank name as stored in the cases data or selected in the Calculator.
  bank: string;
  // Sizing / spacing overrides; the badge is a square by default.
  className?: string;
};

// Lightweight brand badge used next to bank names in case cards and the audit
// widget. Renders a compact rounded square with a recognizable brand mark
// instead of loading external SVG assets.
export default function BankLogo({ bank, className = "w-5 h-5" }: BankLogoProps) {
  const name = bank.toLowerCase();
  const base = `rounded-md inline-flex items-center justify-center shrink-0 font-extrabold text-[11px] leading-none ${className}`;

  // T-Bank / Tinkoff: yellow square with a black "Т".
  if (name.includes("т-банк") || name.includes("тин")) {
    return (
      <span aria-hidden="true" className={base} style={{ backgroundColor: "#FFDD2D", color: "#000000" }}>
        Т
      </span>
    );
  }

  // Sberbank: green square with a white arc-like check mark.
  if (name.includes("сбер")) {
    return (
      <span aria-hidden="true" className={base} style={{ backgroundColor: "#21A038" }}>
        <svg viewBox="0 0 16 16" className="w-[60%] h-[60%]" fill="none" aria-hidden="true">
          <path
            d="M2.5 9.2c1.6 1.7 3.4 2.6 5.5 2.6 2.1 0 3.9-.9 5.5-2.6"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="8" cy="4.6" r="1.7" fill="#FFFFFF" />
        </svg>
      </span>
    );
  }

  // VTB: brand blue square with three white horizontal bars.
  if (name.includes("втб")) {
    return (
      <span aria-hidden="true" className={base} style={{ backgroundColor: "#009FDF" }}>
        <span className="flex flex-col gap-[2px]">
          <span className="block w-3 h-[2px] rounded-full bg-white" />
          <span className="block w-3 h-[2px] rounded-full bg-white" />
          <span className="block w-3 h-[2px] rounded-full bg-white" />
        </span>
      </span>
    );
  }

  // Alfa-Bank: red square with a white "А".
  if (name.includes("альфа")) {
    return (
      <span aria-hidden="true" className={base} style={{ backgroundColor: "#EF3124", color: "#FFFFFF" }}>
        А
      </span>
    );
  }

  // Gazprombank: dark blue square with a white "G".
  if (name.includes("газпром")) {
    return (
      <span aria-hidden="true" className={base} style={{ backgroundColor: "#00579C", color: "#FFFFFF" }}>
        G
      </span>
    );
  }

  // Sovcombank: blue square with a red accent stripe and a white "С".
  if (name.includes("совком")) {
    return (
      <span
        aria-hidden="true"
        className={`${base} relative overflow-hidden`}
        style={{ backgroundColor: "#004C97", color: "#FFFFFF" }}
      >
        <span className="absolute bottom-0 left-0 right-0 h-[3px]" style={{ backgroundColor: "#E31E24" }} />
        С
      </span>
    );
  }

  // Fallback for "Другой банк" and any unknown bank name.
  return (
    <span aria-hidden="true" className={`${base} bg-blue-50 text-[#1D4ED8]`}>
      <Landmark className="w-[62%] h-[62%]" strokeWidth={2.4} />
    </span>
  );
}
