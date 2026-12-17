import { Landmark } from "lucide-react";

type BankLogoProps = {
  // Bank name as stored in the cases data or selected in the Calculator.
  bank: string;
  // Sizing / spacing overrides; the badge is a square by default.
  className?: string;
};

// Recognizable brand badge rendered next to bank names in case cards and the
// audit widget. Each mark is an inline SVG drawn on a rounded square so the
// logo stays crisp at any size and never needs an external asset request.
export default function BankLogo({ bank, className = "w-5 h-5" }: BankLogoProps) {
  const name = bank.toLowerCase();
  const base = `rounded-md inline-flex items-center justify-center shrink-0 overflow-hidden ${className}`;

  // T-Bank / Tinkoff: yellow tile with the heraldic shield and a "Т" inside.
  if (name.includes("т-банк") || name.includes("тин")) {
    return (
      <span aria-hidden="true" className={base} style={{ backgroundColor: "#FFDD2D" }}>
        <svg viewBox="0 0 24 24" className="w-full h-full" fill="none" aria-hidden="true">
          {/* Heraldic shield silhouette with a beveled top edge. */}
          <path
            d="M12 3.2 4.6 6v6.1c0 4.2 3.1 7.2 7.4 8.7 4.3-1.5 7.4-4.5 7.4-8.7V6L12 3.2Z"
            fill="#000000"
          />
          {/* Letter "Т" cut out of the black shield. */}
          <path d="M7.9 9h8.2v1.9h-3.1V17h-2v-6.1H7.9V9Z" fill="#FFDD2D" />
        </svg>
      </span>
    );
  }

  // Sberbank: green tile with the open ring and the checkmark inside.
  if (name.includes("сбер")) {
    return (
      <span aria-hidden="true" className={base} style={{ backgroundColor: "#21A038" }}>
        <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]" fill="none" aria-hidden="true">
          {/* Open ring drawn as an arc that leaves a small gap. */}
          <path
            d="M17.6 8.3A7 7 0 1 0 18 12"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Brand checkmark sitting inside the ring. */}
          <path
            d="M9 12.1l2.2 2.2L15.6 10"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  // VTB: brand blue tile with the three slanted white parallelogram bars.
  if (name.includes("втб")) {
    return (
      <span aria-hidden="true" className={base} style={{ backgroundColor: "#009FDF" }}>
        <svg viewBox="0 0 24 24" className="w-[78%] h-[78%]" fill="none" aria-hidden="true">
          {/* Three slanted bars, top widest to bottom narrowest. */}
          <path d="M5 6.2h9.6l-1.9 2.6H5V6.2Z" fill="#FFFFFF" />
          <path d="M5 10.7h11.5l-1.9 2.6H5v-2.6Z" fill="#FFFFFF" />
          <path d="M5 15.2h7.7l-1.9 2.6H5v-2.6Z" fill="#FFFFFF" />
        </svg>
      </span>
    );
  }

  // Alfa-Bank: red tile with the stylized "А" and its horizontal crossbar.
  if (name.includes("альфа")) {
    return (
      <span aria-hidden="true" className={base} style={{ backgroundColor: "#EF3124" }}>
        <svg viewBox="0 0 24 24" className="w-[66%] h-[66%]" fill="none" aria-hidden="true">
          {/* Two strokes forming the letter "А" plus the brand crossbar. */}
          <path
            d="M12 4.5 4.6 19.5M12 4.5l7.4 15"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path d="M7.3 15.2h9.4" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  // Gazprombank: dark blue tile with the "G" mark and its torch accent.
  if (name.includes("газпром")) {
    return (
      <span aria-hidden="true" className={base} style={{ backgroundColor: "#00579C" }}>
        <svg viewBox="0 0 24 24" className="w-[70%] h-[70%]" fill="none" aria-hidden="true">
          {/* "G" glyph drawn as an open ring with an inward horizontal bar. */}
          <path
            d="M16.8 7.8A6.2 6.2 0 1 0 18.2 12h-3.1"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Downward arrow / torch accent under the glyph. */}
          <path
            d="M12 14.6v3.9M9.9 16.5 12 18.7l2.1-2.2"
            stroke="#FFFFFF"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  // Sovcombank: brand blue tile with the red diagonal accent and a white "С".
  if (name.includes("совком")) {
    return (
      <span aria-hidden="true" className={base} style={{ backgroundColor: "#004C97" }}>
        <svg viewBox="0 0 24 24" className="w-full h-full" fill="none" aria-hidden="true">
          <rect width="24" height="24" fill="#004C97" />
          {/* Red brand stripe running across the lower-right corner. */}
          <path d="M13.5 24 24 10.5V24H13.5Z" fill="#E31E24" />
          {/* White "С" mark. */}
          <path
            d="M12.6 7.2c-2 0-3.4 1.6-3.4 4.3s1.4 4.3 3.4 4.3c1.3 0 2.3-.6 2.9-1.6l-1.2-.9c-.4.6-1 1-1.7 1-1 0-1.7-.9-1.7-2.3s.7-2.3 1.7-2.3c.6 0 1.1.3 1.5.8l1.2-.9c-.6-.9-1.5-1.4-2.7-1.4Z"
            fill="#FFFFFF"
          />
        </svg>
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
