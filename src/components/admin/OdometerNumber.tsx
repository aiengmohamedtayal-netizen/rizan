import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

interface SpringState {
  x: number;
  v: number;
  t: number;
  k: number;
  d: number;
}

function createSpring(x: number, k: number, d: number): SpringState {
  return { x, v: 0, t: x, k, d };
}

function stepSpring(s: SpringState, dt: number): boolean {
  const a = -s.k * (s.x - s.t) - s.d * s.v;
  s.v += a * dt;
  s.x += s.v * dt;
  if (Math.abs(s.x - s.t) < 0.0005 && Math.abs(s.v) < 0.0005) {
    s.x = s.t;
    s.v = 0;
    return false;
  }
  return true;
}

interface ColumnState {
  c: number;
  el: HTMLSpanElement;
  digits: HTMLSpanElement[];
  blurEl: SVGFEGaussianBlurElement | null;
  filterId: string;
  s: SpringState;
  w: SpringState;
  sepEl: HTMLSpanElement | null;
  sepW: SpringState | null;
}

export interface OdometerNumberProps {
  /** Target numeric value (non-negative integer). */
  value: number;
  /** Maximum number of digit columns supported (auto-expands if value is larger). */
  digits?: number;
  /** Insert thousands comma separators when true. */
  group?: boolean;
  /** Optional prefix (rendered before digits in LTR). */
  prefix?: string;
  /** Optional suffix (e.g. currency like "ج.م", rendered neatly alongside). */
  suffix?: string;
  /** Optional className for sizing/color (e.g., "text-2xl font-bold text-foreground"). */
  className?: string;
  /** Optional className for suffix text. */
  suffixClassName?: string;
}

export function OdometerNumber({
  value,
  digits = 6,
  group = false,
  prefix,
  suffix,
  className,
  suffixClassName,
}: OdometerNumberProps) {
  const safeVal = Math.max(0, Math.round(Number.isFinite(value) ? value : 0));
  const neededDigits = Math.max(digits, String(safeVal).length);

  const uid = useId().replace(/:/g, "");
  const rootRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const sepProbeRef = useRef<HTMLSpanElement>(null);
  const svgDefsRef = useRef<SVGDefsElement>(null);
  const colsRef = useRef<ColumnState[]>([]);
  const metricsRef = useRef({ dw: 18, dh: 34, sw: 8 });
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);
  const mountedValRef = useRef<boolean>(false);
  const prevValueRef = useRef<number>(0);
  const reducedMotionRef = useRef<boolean>(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Build DOM columns + SVG filters once per neededDigits / group change
  useEffect(() => {
    const root = rootRef.current;
    const defs = svgDefsRef.current;
    if (!root || !defs) return;

    // Cleanup previous dynamic nodes
    root.innerHTML = "";
    defs.innerHTML = "";
    colsRef.current = [];
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const ns = "http://www.w3.org/2000/svg";
    const cols: ColumnState[] = [];

    // Build columns from most-significant (left) to least-significant (right, c = 0)
    for (let c = neededDigits - 1; c >= 0; c--) {
      const filterId = `odo-blur-${uid}-${c}`;
      const filter = document.createElementNS(ns, "filter");
      filter.setAttribute("id", filterId);
      filter.setAttribute("x", "-10%");
      filter.setAttribute("y", "-50%");
      filter.setAttribute("width", "120%");
      filter.setAttribute("height", "200%");

      const blur = document.createElementNS(ns, "feGaussianBlur");
      blur.setAttribute("in", "SourceGraphic");
      blur.setAttribute("stdDeviation", "0,0");
      filter.appendChild(blur);
      defs.appendChild(filter);

      const colEl = document.createElement("span");
      colEl.className = "odo-col";

      const digitEls: HTMLSpanElement[] = [];
      for (let d = 0; d < 10; d++) {
        const dg = document.createElement("span");
        dg.className = "odo-dg";
        dg.textContent = String(d);
        colEl.appendChild(dg);
        digitEls.push(dg);
      }

      root.appendChild(colEl);

      let sepEl: HTMLSpanElement | null = null;
      let sepW: SpringState | null = null;
      if (group && c > 0 && c % 3 === 0) {
        sepEl = document.createElement("span");
        sepEl.className = "odo-sep";
        sepEl.textContent = ",";
        root.appendChild(sepEl);
        sepW = createSpring(0, 380, 22);
      }

      const initialVisible = c === 0 ? 1 : 0;
      cols.push({
        c,
        el: colEl,
        digits: digitEls,
        blurEl: blur,
        filterId,
        s: createSpring(0, 280, 22),
        w: createSpring(initialVisible, 380, 22),
        sepEl,
        sepW,
      });
    }

    colsRef.current = cols;

    const measure = () => {
      const p = probeRef.current;
      const sp = sepProbeRef.current;
      if (p) {
        const rect = p.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          metricsRef.current.dw = rect.width;
          metricsRef.current.dh = rect.height;
        }
      }
      if (sp) {
        const srect = sp.getBoundingClientRect();
        if (srect.width > 0) {
          metricsRef.current.sw = srect.width;
        }
      }
      renderAll();
    };

    const renderAll = () => {
      const { dw, dh, sw } = metricsRef.current;
      const R = dh * 1.12;
      const reduced = reducedMotionRef.current;

      for (const col of colsRef.current) {
        col.el.style.width = `${Math.max(0, col.w.x * dw).toFixed(2)}px`;
        col.el.style.height = `${dh.toFixed(2)}px`;
        col.el.style.opacity = `${Math.max(0, Math.min(1, col.w.x)).toFixed(3)}`;

        if (col.sepEl && col.sepW) {
          col.sepEl.style.width = `${Math.max(0, col.sepW.x * sw).toFixed(2)}px`;
          col.sepEl.style.height = `${dh.toFixed(2)}px`;
          col.sepEl.style.opacity = `${Math.max(0, Math.min(1, col.sepW.x)).toFixed(3)}`;
        }

        const blurY = reduced ? 0 : Math.min(5.5, Math.abs(col.s.v) * 0.22);
        if (col.blurEl) {
          if (blurY > 0.15) {
            col.blurEl.setAttribute("stdDeviation", `0,${blurY.toFixed(2)}`);
            col.el.style.filter = `url(#${col.filterId})`;
          } else {
            col.el.style.filter = "";
          }
        }

        const pos = col.s.x;
        for (let d = 0; d < 10; d++) {
          let diff = (d - pos) % 10;
          if (diff < -5) diff += 10;
          if (diff >= 5) diff -= 10;
          const a = diff * (Math.PI / 5);
          const dg = col.digits[d];
          if (Math.abs(a) < Math.PI / 2 - 0.04) {
            const cos = Math.cos(a);
            const y = R * Math.sin(a);
            const op = cos * cos * cos;
            dg.style.opacity = op.toFixed(3);
            dg.style.transform = `translate3d(-50%, ${y.toFixed(2)}px, 0) scaleY(${cos.toFixed(3)})`;
            dg.style.visibility = "visible";
          } else {
            dg.style.opacity = "0";
            dg.style.visibility = "hidden";
          }
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;
      let moving = false;

      for (const col of colsRef.current) {
        if (stepSpring(col.s, dt)) moving = true;
        if (stepSpring(col.w, dt)) moving = true;
        if (col.sepW && stepSpring(col.sepW, dt)) moving = true;
      }

      renderAll();

      if (moving) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    const startLoop = () => {
      if (rafRef.current === null) {
        lastTimeRef.current = performance.now();
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    // Store startLoop & renderAll on root element dataset-like closure via ref? Even cleaner: attach helpers
    (root as unknown as { __odoStart?: () => void; __odoRender?: () => void }).__odoStart =
      startLoop;
    (root as unknown as { __odoStart?: () => void; __odoRender?: () => void }).__odoRender =
      renderAll;

    measure();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure);
    }

    const ro = new ResizeObserver(measure);
    if (probeRef.current) ro.observe(probeRef.current);

    mountedValRef.current = false;
    prevValueRef.current = 0;

    return () => {
      ro.disconnect();
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [neededDigits, group, uid]);

  // Animate to target value whenever safeVal changes
  useEffect(() => {
    const root = rootRef.current as
      | (HTMLDivElement & { __odoStart?: () => void; __odoRender?: () => void })
      | null;
    if (!root || colsRef.current.length === 0) return;

    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const applyTarget = (
      fromVal: number,
      targetVal: number,
      immediate: boolean
    ) => {
      const str = String(targetVal);
      const len = str.length;

      for (const col of colsRef.current) {
        const isVisible = col.c < len;
        const pow = Math.pow(10, col.c);
        const dTarget = Math.floor(targetVal / pow) % 10;
        const rawStep = Math.floor(targetVal / pow) - Math.floor(fromVal / pow);

        const commit = () => {
          if (immediate) {
            col.s.x = dTarget;
            col.s.v = 0;
            col.s.t = dTarget;
            col.w.x = isVisible ? 1 : 0;
            col.w.v = 0;
            col.w.t = isVisible ? 1 : 0;
            if (col.sepW) {
              const sepVis = len > col.c;
              col.sepW.x = sepVis ? 1 : 0;
              col.sepW.v = 0;
              col.sepW.t = sepVis ? 1 : 0;
            }
            root.__odoRender?.();
          } else {
            if (Math.abs(rawStep) <= 12) {
              col.s.t = Math.round(col.s.t) + rawStep;
            } else {
              const curMod = ((Math.round(col.s.t) % 10) + 10) % 10;
              const delta =
                rawStep > 0
                  ? ((dTarget - curMod + 10) % 10) + 10
                  : -(((curMod - dTarget + 10) % 10) + 10);
              col.s.t = Math.round(col.s.t) + delta;
            }
            col.w.t = isVisible ? 1 : 0;
            if (col.sepW) {
              col.sepW.t = len > col.c ? 1 : 0;
            }
            root.__odoStart?.();
          }
        };

        if (immediate) {
          commit();
        } else {
          // Staggered carry ripple from right to left (55ms per column)
          const delay = col.c * 55;
          if (delay === 0) {
            commit();
          } else {
            const tid = window.setTimeout(commit, delay);
            timersRef.current.push(tid);
          }
        }
      }
    };

    const reduced = reducedMotionRef.current;
    if (reduced) {
      applyTarget(0, safeVal, true);
      mountedValRef.current = true;
      prevValueRef.current = safeVal;
      return;
    }

    if (!mountedValRef.current) {
      mountedValRef.current = true;
      prevValueRef.current = safeVal;
      // Brief delay on mount so the user sees the signature odometer roll from 0
      const tid = window.setTimeout(() => {
        applyTarget(0, safeVal, false);
      }, 90);
      timersRef.current.push(tid);
    } else if (prevValueRef.current !== safeVal) {
      const from = prevValueRef.current;
      prevValueRef.current = safeVal;
      applyTarget(from, safeVal, false);
    }
  }, [safeVal, neededDigits, group]);

  return (
    <div
      className={cn(
        "odo-wrap inline-flex items-baseline gap-1.5 select-none",
        className
      )}
      aria-label={`${prefix ?? ""}${group ? safeVal.toLocaleString("en-US") : safeVal}${suffix ? ` ${suffix}` : ""}`}
    >
      {/* Hidden SVG filters for vertical velocity motion blur */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed h-0 w-0 overflow-hidden"
      >
        <defs ref={svgDefsRef} />
      </svg>

      {/* Hidden metric probes matching inherited font size & weight */}
      <span
        ref={probeRef}
        aria-hidden="true"
        className="odo-probe finance-numbers"
      >
        8
      </span>
      <span
        ref={sepProbeRef}
        aria-hidden="true"
        className="odo-probe finance-numbers"
      >
        ,
      </span>

      {/* LTR Odometer Drum */}
      <div
        dir="ltr"
        className="finance-numbers inline-flex items-center leading-none"
      >
        {prefix && <span className="odo-pre mr-0.5">{prefix}</span>}
        <div ref={rootRef} className="odo" aria-hidden="true" />
      </div>

      {suffix && (
        <span
          className={cn(
            "text-xs font-medium text-muted-foreground",
            suffixClassName
          )}
        >
          {suffix}
        </span>
      )}
    </div>
  );
}
