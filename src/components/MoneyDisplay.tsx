import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

interface MoneyDisplayProps {
  amount: number;
  currency?: string;
  className?: string;
  strikethrough?: boolean;
}

export function MoneyDisplay({
  amount,
  currency = "ج.م",
  className,
  strikethrough = false,
}: MoneyDisplayProps) {
  return (
    <span
      className={cn(
        "money-display currency-ltr",
        strikethrough && "line-through text-muted-foreground opacity-75",
        className
      )}
    >
      <span className="finance-numbers">{formatNumber(amount)}</span>
      <span className="text-[0.82em] opacity-85">{currency}</span>
    </span>
  );
}
