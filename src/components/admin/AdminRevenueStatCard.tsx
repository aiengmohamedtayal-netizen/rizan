import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { formatNumber } from "@/lib/format";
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

const RANGE_LABELS = ["أسبوع", "شهر", "سنة"] as const;
const POINT_COUNT = 12;

export function AdminRevenueStatCard({ className }: { className?: string }) {
  const { orders, config } = useStore();
  const [rangeIdx, setRangeIdx] = useState<number>(1);

  const chartRef = useRef<SVGSVGElement | null>(null);
  const lineRef = useRef<SVGPathElement | null>(null);
  const fillRef = useRef<SVGPathElement | null>(null);
  const dotRef = useRef<HTMLSpanElement | null>(null);
  const bigRef = useRef<HTMLParagraphElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const ptSprings = useRef<SpringState[]>(
    Array.from({ length: POINT_COUNT }, () => createSpring(0.08, 200, 17))
  );
  const valSpring = useRef<SpringState>(createSpring(0, 160, 22));
  const pxSpring = useRef<SpringState>(createSpring(0, 380, 30));
  const pwSpring = useRef<SpringState>(createSpring(0, 380, 30));
  const staggerTimers = useRef<number[]>([]);

  const rangeData = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== "cancelled");
    const now = Date.now();

    const buildBuckets = (daysSpan: number) => {
      const spanMs = daysSpan * 24 * 60 * 60 * 1000;
      const startMs = now - spanMs;
      const prevStartMs = startMs - spanMs;
      const bucketMs = spanMs / POINT_COUNT;

      const buckets = Array.from({ length: POINT_COUNT }, () => 0);
      let total = 0;
      let prevTotal = 0;
      let count = 0;

      for (const ord of activeOrders) {
        const ts = new Date(ord.createdAt).getTime();
        if (Number.isNaN(ts)) continue;
        if (ts >= startMs && ts <= now + 60_000) {
          total += ord.total;
          count += 1;
          const idx = clamp(
            Math.floor((ts - startMs) / bucketMs),
            0,
            POINT_COUNT - 1
          );
          buckets[idx] += ord.total;
        } else if (ts >= prevStartMs && ts < startMs) {
          prevTotal += ord.total;
        }
      }

      const maxVal = Math.max(...buckets, 0);
      const pts =
        maxVal > 0
          ? buckets.map((b) => 0.1 + (b / maxVal) * 0.82)
          : buckets.map((_, i) => 0.12 + Math.sin(i * 0.55) * 0.04);

      const deltaPct =
        prevTotal > 0
          ? ((total - prevTotal) / prevTotal) * 100
          : total > 0
          ? 100
          : 0;

      return { total, count, deltaPct, pts };
    };

    return [buildBuckets(7), buildBuckets(30), buildBuckets(365)];
  }, [orders]);

  const activeRange = rangeData[rangeIdx];

  // Retarget springs when range or live orders data changes
  useEffect(() => {
    const btn = btnRefs.current[rangeIdx];
    if (btn) {
      pxSpring.current.t = btn.offsetLeft;
      pwSpring.current.t = btn.offsetWidth;
      if (pwSpring.current.x === 0) {
        pxSpring.current.x = pxSpring.current.t;
        pwSpring.current.x = pwSpring.current.t;
      }
    }

    valSpring.current.t = activeRange.total;

    staggerTimers.current.forEach((id) => window.clearTimeout(id));
    staggerTimers.current = [];
    ptSprings.current.forEach((p, idx) => {
      const tid = window.setTimeout(() => {
        p.t = activeRange.pts[idx];
      }, idx * 28);
      staggerTimers.current.push(tid);
    });
  }, [rangeIdx, activeRange]);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;

      if (reduceMotion) {
        ptSprings.current.forEach((p) => {
          p.x = p.t;
          p.v = 0;
        });
        [valSpring.current, pxSpring.current, pwSpring.current].forEach((s) => {
          s.x = s.t;
          s.v = 0;
        });
      } else {
        const sub = 4;
        for (let k = 0; k < sub; k++) {
          const subDt = dt / sub;
          ptSprings.current.forEach((p) => stepSpring(p, subDt));
          stepSpring(valSpring.current, subDt);
          stepSpring(pxSpring.current, subDt);
          stepSpring(pwSpring.current, subDt);
        }
      }

      const chart = chartRef.current;
      const line = lineRef.current;
      const fill = fillRef.current;
      const dot = dotRef.current;

      if (chart && line && fill && dot) {
        const W = Math.max(120, chart.clientWidth || 320);
        const H = 112;
        const n = ptSprings.current.length;
        chart.setAttribute("viewBox", `0 0 ${W} ${H}`);

        const xy = ptSprings.current.map((p, i) => [
          6 + (i / (n - 1)) * (W - 12),
          10 + (1 - clamp(p.x, -0.05, 1.05)) * (H - 20),
        ]);

        let d = `M${xy[0][0].toFixed(2)} ${xy[0][1].toFixed(2)}`;
        for (let i = 0; i < n - 1; i++) {
          const p0 = xy[i - 1] || xy[i];
          const p1 = xy[i];
          const p2 = xy[i + 1];
          const p3 = xy[i + 2] || p2;
          d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(2)} ${(
            p1[1] +
            (p2[1] - p0[1]) / 6
          ).toFixed(2)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(2)} ${(
            p2[1] -
            (p3[1] - p1[1]) / 6
          ).toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
        }

        line.setAttribute("d", d);
        fill.setAttribute(
          "d",
          `${d} L${xy[n - 1][0].toFixed(2)} ${H} L${xy[0][0].toFixed(2)} ${H} Z`
        );
        const [lx, ly] = xy[n - 1];
        dot.style.transform = `translate(${(lx - 4.5).toFixed(2)}px, ${(
          ly - 4.5
        ).toFixed(2)}px)`;
      }

      if (bigRef.current) {
        bigRef.current.textContent = `${formatNumber(
          Math.max(0, Math.round(valSpring.current.x))
        )} ${config.currency}`;
      }

      if (pillRef.current) {
        pillRef.current.style.transform = `translateX(${pxSpring.current.x.toFixed(
          2
        )}px)`;
        pillRef.current.style.width = `${Math.max(
          0,
          pwSpring.current.x
        ).toFixed(2)}px`;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    const onResize = () => {
      const btn = btnRefs.current[rangeIdx];
      if (btn) {
        pxSpring.current.t = btn.offsetLeft;
        pwSpring.current.t = btn.offsetWidth;
      }
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      staggerTimers.current.forEach((id) => window.clearTimeout(id));
    };
  }, [config.currency, rangeIdx]);

  return (
    <div className={cn("finance-card p-6 flex flex-col justify-between gap-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            إجمالي الإيرادات ({RANGE_LABELS[rangeIdx]})
          </p>
          <p
            ref={bigRef}
            className="finance-numbers text-3xl font-bold text-foreground mt-1 leading-tight"
          >
            {formatNumber(activeRange.total)} {config.currency}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1">
          <span
            className={cn(
              "finance-numbers px-2.5 py-1 rounded-full text-xs font-bold",
              activeRange.deltaPct >= 0
                ? "bg-primary/15 text-primary dark:bg-success/20 dark:text-success"
                : "bg-destructive/15 text-destructive"
            )}
          >
            {activeRange.deltaPct >= 0 ? "+" : ""}
            {activeRange.deltaPct.toFixed(1)}%
          </span>
          <span className="text-[11px] text-muted-foreground">
            <span className="finance-numbers font-semibold text-foreground">
              {activeRange.count}
            </span>{" "}
            طلب
          </span>
        </div>
      </div>

      {/* Smooth Spring Area Chart (LTR geometry) */}
      <div dir="ltr" className="relative my-1">
        <svg
          ref={chartRef}
          className="block w-full h-28 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="rizanStatArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.32" />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path ref={fillRef} fill="url(#rizanStatArea)" />
          <path
            ref={lineRef}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span
          ref={dotRef}
          className="absolute left-0 top-0 h-[9px] w-[9px] rounded-full bg-primary ring-4 ring-primary/20 will-change-transform pointer-events-none"
        />
      </div>

      {/* Sliding Segmented Control (Week / Month / Year) */}
      <div className="relative flex p-1 rounded-full bg-surface-subtle border border-border-subtle">
        <span
          ref={pillRef}
          aria-hidden="true"
          className="absolute left-0 top-1 bottom-1 rounded-full bg-secondary will-change-[transform,width] pointer-events-none"
        />
        {RANGE_LABELS.map((label, idx) => (
          <button
            key={label}
            type="button"
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            onClick={() => setRangeIdx(idx)}
            className={cn(
              "relative z-10 flex-1 py-1.5 text-xs font-semibold transition-colors cursor-pointer rounded-full focus-ring",
              rangeIdx === idx
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
