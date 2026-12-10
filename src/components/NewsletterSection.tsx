import React, { useEffect, useRef, useState } from "react";
import { Mail, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { storeRepository } from "@/services/storeRepository";
import { useStore } from "@/context/StoreContext";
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

export function NewsletterSection() {
  const { config } = useStore();
  const [hasValue, setHasValue] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isErr, setIsErr] = useState(false);
  const [isOk, setIsOk] = useState(false);
  const [helpText, setHelpText] = useState("");

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const fieldRef = useRef<HTMLFormElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);
  const caretRef = useRef<HTMLSpanElement | null>(null);
  const labelRef = useRef<HTMLLabelElement | null>(null);

  const spansRef = useRef<HTMLSpanElement[]>([]);
  const prevRef = useRef("");
  const scrollRef = useRef(0);
  const lastMoveRef = useRef(0);
  const focusedRef = useRef(false);
  const busyRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const C = useRef(createSpring(0, 700, 32));
  const LB = useRef(createSpring(0, 420, 26));
  const W = useRef(createSpring(0, 300, 20));
  const shake = useRef(createSpring(0, 700, 10));

  const syncText = () => {
    const input = inputRef.current;
    const layer = layerRef.current;
    if (!input || !layer) return;

    const next = input.value;
    const prev = prevRef.current;
    if (next === prev) return;

    let a = 0;
    while (a < prev.length && a < next.length && prev[a] === next[a]) a++;
    let b = 0;
    while (
      b < prev.length - a &&
      b < next.length - a &&
      prev[prev.length - 1 - b] === next[next.length - 1 - b]
    ) {
      b++;
    }

    const gone = spansRef.current.splice(a, prev.length - a - b);
    gone.forEach((s) => {
      const left = s.offsetLeft;
      s.classList.remove("in", "nope");
      s.style.left = `${left}px`;
      s.classList.add("out");
      window.setTimeout(() => s.remove(), 360);
    });

    const ins = next.slice(a, next.length - b);
    const refNode = spansRef.current[a] || null;
    const fresh = [...ins].map((ch, i) => {
      const s = document.createElement("span");
      s.className = "springy-ch in";
      s.textContent = ch === " " ? "\u00a0" : ch;
      s.style.setProperty("--d", `${Math.min(i, 30) * 18}ms`);
      layer.insertBefore(s, refNode);
      return s;
    });
    spansRef.current.splice(a, 0, ...fresh);
    prevRef.current = next;
    lastMoveRef.current = performance.now();
    setHasValue(Boolean(next));
    setIsErr(false);
    setHelpText("");
  };

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const caretTarget = () => {
      const input = inputRef.current;
      const spans = spansRef.current;
      const i = input?.selectionEnd ?? spans.length;
      if (!spans.length) return 0;
      if (i < spans.length) return spans[i].offsetLeft;
      const lastSpan = spans[spans.length - 1];
      return lastSpan.offsetLeft + lastSpan.offsetWidth;
    };

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;

      const input = inputRef.current;
      const layer = layerRef.current;
      const caret = caretRef.current;
      const label = labelRef.current;
      const field = fieldRef.current;

      C.current.t = caretTarget();
      LB.current.t = focusedRef.current || Boolean(input?.value) ? 1 : 0;

      const sub = 4;
      for (let k = 0; k < sub; k++) {
        const subDt = dt / sub;
        stepSpring(C.current, subDt);
        stepSpring(LB.current, subDt);
        stepSpring(W.current, subDt);
        stepSpring(shake.current, subDt);
      }

      if (layer && input && caret) {
        const boxW = layer.parentElement?.clientWidth || 240;
        const want = Math.max(0, C.current.t - boxW + 6);
        scrollRef.current += (want - scrollRef.current) * 0.25;
        if (Math.abs(want - scrollRef.current) < 0.3) scrollRef.current = want;
        layer.style.transform = `translateX(${-scrollRef.current}px)`;
        input.scrollLeft = scrollRef.current;

        const speed = Math.abs(C.current.v);
        const stretch = Math.min(speed / 80, 7);
        caret.style.width = `${2 + stretch}px`;
        caret.style.transform = `translateX(${
          C.current.x - scrollRef.current - (C.current.v > 0 ? stretch : 0)
        }px)`;
        const idle = performance.now() - lastMoveRef.current > 550 && speed < 5;
        caret.style.opacity = focusedRef.current && !busyRef.current ? "1" : "0";
        caret.classList.toggle("blink", focusedRef.current && idle);
      }

      if (label) {
        const f = LB.current.x;
        label.style.transform = `translateY(${-13 * f}px) scale(${1 - 0.28 * f})`;
      }

      if (field) {
        field.style.width = W.current.x > 1 ? `${W.current.x}px` : "";
        field.style.transform = `translateX(${shake.current.x}px)`;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyRef.current) return;
    const input = inputRef.current;
    const wrap = wrapRef.current;
    if (!input || !wrap) return;

    const v = input.value.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

    if (!valid) {
      spansRef.current.forEach((s, i) => {
        s.classList.remove("in", "nope");
        void s.offsetWidth;
        s.style.setProperty("--d", `${i * 14}ms`);
        s.classList.add("nope");
      });
      setIsErr(true);
      setHelpText(
        v
          ? "صيغة البريد الإلكتروني غير صحيحة، يرجى التحقق منها"
          : "أدخل بريدك الإلكتروني أولاً"
      );
      shake.current.v += 420;
      input.focus();
      return;
    }

    busyRef.current = true;
    await storeRepository.addSubscriber(v);
    toast.success("تم تسجيل بريدك الإلكتروني بنجاح لتصلك أحدث عروض ريزان");

    spansRef.current.forEach((s, i) => {
      s.classList.remove("in", "nope");
      void s.offsetWidth;
      s.style.setProperty("--d", `${i * 16}ms`);
      s.classList.add("fly");
    });

    const flyDelay = 250 + spansRef.current.length * 16;
    const t1 = window.setTimeout(() => {
      const fullW = wrap.clientWidth;
      W.current.x = fullW;
      W.current.v = 0;
      W.current.k = 300;
      W.current.c = 20;
      W.current.t = 240;
      setIsOk(true);
      setHelpText("");
      input.blur();
    }, flyDelay);

    const t2 = window.setTimeout(() => {
      setIsOk(false);
      W.current.k = 240;
      W.current.c = 20;
      W.current.t = wrap.clientWidth;
      const t3 = window.setTimeout(() => {
        W.current.x = 0;
        W.current.t = 0;
        W.current.v = 0;
      }, 600);
      timersRef.current.push(t3);

      input.value = "";
      prevRef.current = "";
      spansRef.current.forEach((s) => s.remove());
      spansRef.current = [];
      setHasValue(false);
      busyRef.current = false;
    }, 2800 + spansRef.current.length * 16);

    timersRef.current.push(t1, t2);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6">
      <div className="finance-card p-6 sm:p-10 flex flex-col lg:flex-row items-center justify-between gap-8">
        <div className="space-y-2 text-center lg:text-right max-w-lg">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5 text-[#ECA43B]" />
            <span>النشرة البريدية الحصرية</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
            اشترك لتصلك أحدث العروض والمنتجات
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            سجّل بريدك الإلكتروني لتصلك إشعارات الإصدارات الجديدة وأكواد الخصم الحصرية من متجر {config.storeName}.
          </p>
        </div>

        {/* Springy Input (LTR geometry for email address + character springs) */}
        <div
          ref={wrapRef}
          dir="ltr"
          className="w-full max-w-[360px] flex flex-col items-center gap-2.5"
        >
          <form
            ref={fieldRef}
            onSubmit={handleSubmit}
            noValidate
            className={cn(
              "relative w-full h-[60px] rounded-full overflow-hidden border transition-colors duration-300 will-change-[width,transform]",
              isOk
                ? "bg-primary border-primary"
                : isErr
                ? "bg-surface-subtle border-[#ECA43B] ring-1 ring-[#ECA43B]"
                : isFocused
                ? "bg-surface-subtle border-primary"
                : "bg-surface-subtle border-border"
            )}
          >
            <label
              ref={labelRef}
              htmlFor="rizan-newsletter-email"
              className={cn(
                "absolute left-[22px] top-[20px] text-sm text-muted-foreground origin-top-left pointer-events-none whitespace-nowrap transition-opacity duration-200 flex items-center gap-1.5",
                isOk && "opacity-0"
              )}
            >
              <Mail className="h-3.5 w-3.5 opacity-75" />
              <span>Email address</span>
            </label>

            <div
              className={cn(
                "absolute left-[22px] right-[62px] top-[27px] h-6 transition-opacity duration-200",
                isOk && "opacity-0 pointer-events-none"
              )}
            >
              <div className="absolute inset-0 overflow-hidden whitespace-pre pointer-events-none">
                <div
                  ref={layerRef}
                  className="absolute left-0 top-0 h-6 leading-6 whitespace-pre"
                />
              </div>
              <input
                ref={inputRef}
                id="rizan-newsletter-email"
                type="email"
                inputMode="email"
                autoComplete="off"
                spellCheck={false}
                onInput={syncText}
                onFocus={() => {
                  focusedRef.current = true;
                  setIsFocused(true);
                }}
                onBlur={() => {
                  focusedRef.current = false;
                  setIsFocused(false);
                }}
                onKeyDown={() => {
                  lastMoveRef.current = performance.now();
                }}
                onKeyUp={() => {
                  lastMoveRef.current = performance.now();
                }}
                onClick={() => {
                  lastMoveRef.current = performance.now();
                }}
                onSelect={() => {
                  lastMoveRef.current = performance.now();
                }}
                className="absolute inset-0 w-full h-full border-0 outline-none bg-transparent p-0 text-base font-medium leading-6 text-transparent caret-transparent selection:bg-secondary/60"
                style={{
                  fontFamily:
                    '"IBM Plex Sans Arabic", ui-sans-serif, system-ui, sans-serif',
                }}
              />
              <span
                ref={caretRef}
                className="springy-caret absolute left-0 top-[2px] w-[2px] h-5 rounded-sm bg-foreground opacity-0 pointer-events-none origin-left"
              />
            </div>

            <button
              type="submit"
              aria-label="اشتراك في النشرة البريدية"
              className={cn(
                "absolute right-2 top-2 h-11 w-11 rounded-full border-0 bg-primary text-primary-foreground grid place-items-center cursor-pointer transition-all duration-300",
                !hasValue && "scale-[0.84] opacity-40",
                isOk && "opacity-0 pointer-events-none"
              )}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>

            <div
              dir="rtl"
              aria-hidden={!isOk}
              className={cn(
                "absolute inset-0 flex items-center justify-center gap-2 text-primary-foreground text-sm font-semibold whitespace-nowrap pointer-events-none transition-all duration-500",
                isOk ? "opacity-100 scale-100 delay-150" : "opacity-0 scale-90"
              )}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path
                  d="M5 12.5l4.5 4.5L19 7.5"
                  style={{
                    strokeDasharray: 24,
                    strokeDashoffset: isOk ? 0 : 24,
                    transition: "stroke-dashoffset 0.45s cubic-bezier(0.65,0,0.35,1) 0.25s",
                  }}
                />
              </svg>
              <span>تم الاشتراك بنجاح</span>
            </div>
          </form>

          <p
            dir="rtl"
            aria-live="polite"
            className={cn(
              "text-xs min-h-[18px] text-center transition-colors",
              isErr ? "text-[#ECA43B] font-medium" : "text-muted-foreground"
            )}
          >
            {helpText}
          </p>
        </div>
      </div>
    </section>
  );
}
