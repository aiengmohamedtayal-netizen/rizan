import { useEffect, useRef } from "react";
import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SpringState {
  x: number;
  v: number;
  t: number;
  k: number;
  c: number;
}

function createSpring(x: number, k = 400, c = 30): SpringState {
  return { x, v: 0, t: x, k, c };
}

function stepSpring(s: SpringState, dt: number): void {
  const a = -s.k * (s.x - s.t) - s.c * s.v;
  s.v += a * dt;
  s.x += s.v * dt;
}

function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

export const ORDER_JOURNEY_STEPS = [
  "اختيار العطر",
  "السلة",
  "بيانات الشحن",
  "التأكيد والفاتورة",
];

interface StepProgressCardProps {
  currentStep: number; // 0..3
  steps?: string[];
  title?: string;
  subtitle?: string;
  compact?: boolean;
  ctaHref?: string;
  ctaLabel?: string;
  className?: string;
}

export function StepProgressCard({
  currentStep,
  steps = ORDER_JOURNEY_STEPS,
  title = "مسار إتمام طلبك",
  subtitle,
  compact = false,
  ctaHref,
  ctaLabel,
  className,
}: StepProgressCardProps) {
  const N = steps.length;
  const clampedStep = clamp(currentStep, 0, N - 1);

  const barRef = useRef<HTMLSpanElement | null>(null);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const numRefs = useRef<(HTMLElement | null)[]>([]);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);

  const curRef = useRef(-1);
  const lineSpring = useRef<SpringState>(createSpring(0, 160, 22));
  const stepSprings = useRef(
    steps.map(() => ({
      f: createSpring(0, 260, 24),
      c: createSpring(0, 140, 20),
      p: createSpring(1, 500, 14),
      on: createSpring(0, 300, 26),
    }))
  );
  const checkTimers = useRef<number[]>([]);

  useEffect(() => {
    const i = clampedStep;
    const isInitial = curRef.current === -1;
    curRef.current = i;

    lineSpring.current.t = i / (N - 1);
    checkTimers.current.forEach((id) => window.clearTimeout(id));
    checkTimers.current = [];

    stepSprings.current.forEach((s, k) => {
      const done = k < i || (i === N - 1 && k === N - 1);
      s.f.t = done ? 1 : 0;
      s.on.t = k === i && !done ? 1 : 0;
      if (done) {
        const tid = window.setTimeout(
          () => {
            s.c.t = 1;
          },
          isInitial ? 60 : 120
        );
        checkTimers.current.push(tid);
      } else {
        s.c.t = 0;
      }
    });

    if (!isInitial) {
      stepSprings.current[i].p.x = 0.7;
      stepSprings.current[i].p.v = 6;
    } else {
      stepSprings.current[i].p.x = 0.85;
      stepSprings.current[i].p.v = 4;
    }
  }, [clampedStep, N]);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;

      const sub = 4;
      for (let k = 0; k < sub; k++) {
        const subDt = dt / sub;
        stepSpring(lineSpring.current, subDt);
        stepSprings.current.forEach((s) => {
          stepSpring(s.f, subDt);
          stepSpring(s.c, subDt);
          stepSpring(s.p, subDt);
          stepSpring(s.on, subDt);
        });
      }

      if (barRef.current) {
        barRef.current.style.width = `${(
          clamp(lineSpring.current.x, 0, 1) * 100
        ).toFixed(3)}%`;
      }

      stepSprings.current.forEach((s, idx) => {
        const dotEl = dotRefs.current[idx];
        const numEl = numRefs.current[idx];
        const pathEl = pathRefs.current[idx];
        const f = clamp(s.f.x, 0, 1);
        const o = clamp(s.on.x, 0, 1);

        if (dotEl) {
          dotEl.style.background =
            f > 0.01
              ? `color-mix(in srgb, var(--primary) ${(f * 100).toFixed(1)}%, var(--secondary))`
              : o > 0.01
              ? `color-mix(in srgb, var(--foreground) ${(o * 100).toFixed(1)}%, var(--secondary))`
              : "";
          dotEl.style.color =
            f > 0.5
              ? "var(--primary-foreground)"
              : o > 0.5
              ? "var(--background)"
              : "";
          dotEl.style.transform = reduceMotion
            ? "scale(1)"
            : `scale(${s.p.x.toFixed(4)})`;
        }
        if (numEl) {
          numEl.style.opacity = (1 - f).toFixed(3);
        }
        if (pathEl) {
          pathEl.style.strokeDashoffset = (
            22 *
            (1 - clamp(s.c.x, 0, 1))
          ).toFixed(2);
        }
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      checkTimers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const defaultSubtitle =
    clampedStep === 0
      ? "اختر عطرك المفضل وأضفه للسلة"
      : clampedStep === 1
      ? "عطرك في السلة — يمكنك الانتقال لإتمام الطلب"
      : clampedStep === 2
      ? "أكمل بيانات الشحن لتأكيد الطلب"
      : "تم تأكيد طلبك وفاتورتك جاهزة للتحميل";

  return (
    <div
      className={cn(
        compact
          ? "rounded-xl border border-border-subtle bg-surface-subtle px-4 py-3.5 space-y-2.5 select-none"
          : "finance-card p-5 flex flex-col justify-between gap-4 select-none",
        className
      )}
    >
      {!compact && (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-foreground">{title}</h2>
            <span className="finance-numbers text-[11px] font-semibold px-2 py-0.5 rounded-full bg-secondary text-foreground">
              {clampedStep + 1} / {N}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {subtitle || defaultSubtitle}
          </p>
        </div>
      )}

      {/* RTL-friendly progression: index 0 on the right -> index N-1 on the left */}
      <div dir="rtl" className="w-full py-1">
        <div className="relative h-8 mx-6">
          <div className="absolute left-0 right-0 top-[14px] h-1 rounded-full bg-secondary" />
          <span
            ref={barRef}
            className="absolute right-0 top-[14px] h-1 rounded-full bg-primary will-change-[width]"
            style={{ width: "0%" }}
          />
          <div className="absolute inset-0">
            {steps.map((name, idx) => (
              <span
                key={name}
                ref={(el) => {
                  dotRefs.current[idx] = el;
                }}
                style={{
                  right: `${(idx / (N - 1)) * 100}%`,
                }}
                className="absolute top-0 -mr-4 h-8 w-8 rounded-full bg-secondary text-muted-foreground grid place-items-center text-xs font-bold will-change-transform"
              >
                <b
                  ref={(el) => {
                    numRefs.current[idx] = el;
                  }}
                  className="absolute font-bold finance-numbers"
                >
                  {idx + 1}
                </b>
                <svg
                  viewBox="0 0 24 24"
                  className="absolute h-4 w-4 fill-none stroke-[var(--primary-foreground)]"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path
                    ref={(el) => {
                      pathRefs.current[idx] = el;
                    }}
                    d="M5 12.5l4.5 4.5L19 7.5"
                    style={{ strokeDasharray: 22, strokeDashoffset: 22 }}
                  />
                </svg>
              </span>
            ))}
          </div>
        </div>

        <div className="relative h-5 mx-6 mt-2.5">
          {steps.map((name, idx) => (
            <span
              key={name}
              style={{
                right: `${(idx / (N - 1)) * 100}%`,
              }}
              className={cn(
                "absolute top-0 translate-x-1/2 text-[10px] sm:text-[11px] whitespace-nowrap transition-colors duration-300",
                idx <= clampedStep
                  ? "text-foreground font-semibold"
                  : "text-muted-foreground"
              )}
            >
              {name}
            </span>
          ))}
        </div>
      </div>

      {!compact && ctaHref && ctaLabel && (
        <Button asChild size="sm" className="w-full">
          <Link href={ctaHref}>
            <span>{ctaLabel}</span>
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
    </div>
  );
}
