import { cn } from "@/lib/utils";

interface BrandLogoProps {
  name: string;
  tagline?: string;
  letter?: string;
  logoImage?: string;
  accentColor?: string;
  size?: "compact" | "inline" | "stacked";
  className?: string;
}

export function BrandLogo({
  name,
  tagline,
  letter = "ر",
  logoImage,
  accentColor = "#145242",
  size = "inline",
  className,
}: BrandLogoProps) {
  const logoHeightClass =
    size === "compact"
      ? "h-8 w-auto"
      : size === "stacked"
      ? "h-20 sm:h-24 w-auto"
      : "h-[42px] w-auto";

  const titleClass =
    size === "compact"
      ? "text-base font-bold"
      : size === "stacked"
      ? "text-[26px] font-bold"
      : "text-2xl font-bold";

  const displayLetter = (letter || name || "ر").trim().slice(0, 1);

  return (
    <div
      className={cn(
        "inline-flex items-center gap-3 select-none",
        size === "stacked" && "flex-col text-center gap-3",
        className
      )}
    >
      {logoImage ? (
        <img
          src={logoImage}
          alt={name}
          className={cn(logoHeightClass, "shrink-0 object-contain")}
        />
      ) : (
        <svg
          viewBox="0 0 72 72"
          className={cn(logoHeightClass, "shrink-0")}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="perfumeLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={accentColor || "#5f9dff"} />
              <stop offset="58%" stopColor="#347be8" />
              <stop offset="100%" stopColor="#1f56b5" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="72" height="72" rx="22" fill="#10203d" />
          <rect
            x="4"
            y="4"
            width="64"
            height="64"
            rx="18"
            fill="url(#perfumeLogoGrad)"
            fillOpacity="0.88"
          />
          <path
            d="M54 14 C60 15 62 21 57 26 C53 29 48 27 48 22 C48 18 50 15 54 14 Z"
            fill="#72e3c1"
          />
          <path
            d="M55 17 C53 20 52 22 50 25"
            stroke="#3f9f81"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <text
            x="35"
            y="47"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="33"
            fontWeight="700"
            fontFamily="'Norsal', 'IBM Plex Sans Arabic', sans-serif"
          >
            {displayLetter}
          </text>
        </svg>
      )}

      <div className={cn("min-w-0", size === "stacked" ? "text-center" : "text-right")}>
        <div
          className={cn(
            titleClass,
            "font-brand-name leading-tight text-foreground truncate"
          )}
        >
          {name}
        </div>
        {tagline && size !== "compact" && (
          <div className="text-xs text-muted-foreground truncate mt-0.5">
            {tagline}
          </div>
        )}
      </div>
    </div>
  );
}
