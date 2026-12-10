import React, { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";

export interface TabPillItem {
  href: string;
  label: string;
}

interface TabPillNavProps {
  items: TabPillItem[];
  activeHref: string;
  className?: string;
}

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

function tuneSpring(
  s: SpringState,
  k: number,
  c: number,
  reduceMotion: boolean
): void {
  s.k = k;
  s.c = reduceMotion ? 2 * Math.sqrt(k) : c;
}

function stepSpring(s: SpringState, dt: number): void {
  const a = -s.k * (s.x - s.t) - s.c * s.v;
  s.v += a * dt;
  s.x += s.v * dt;
}

function isSettled(s: SpringState): boolean {
  return Math.abs(s.x - s.t) < 0.05 && Math.abs(s.v) < 0.05;
}

export function TabPillNav({ items, activeHref, className }: TabPillNavProps) {
  const [, setLocation] = useLocation();
  const navRef = useRef<HTMLElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  const springA = useRef<SpringState>(createSpring(0));
  const springB = useRef<SpringState>(createSpring(0));
  const prevIndexRef = useRef<number>(-1);
  const rafIdRef = useRef<number | null>(null);

  const activeIndex = items.findIndex((item) => item.href === activeHref);

  const renderPill = (visible: boolean) => {
    const pill = pillRef.current;
    if (!pill) return;
    if (!visible) {
      pill.style.opacity = "0";
      return;
    }
    const A = springA.current;
    const B = springB.current;
    pill.style.opacity = "1";
    pill.style.transform = `translateX(${A.x.toFixed(2)}px)`;
    pill.style.width = `${Math.max(0, B.x - A.x).toFixed(2)}px`;
  };

  const stopLoop = () => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  };

  const startLoop = () => {
    if (rafIdRef.current !== null) return;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;

      const A = springA.current;
      const B = springB.current;
      const sub = 4;
      for (let k = 0; k < sub; k++) {
        stepSpring(A, dt / sub);
        stepSpring(B, dt / sub);
      }

      if (isSettled(A) && isSettled(B)) {
        A.x = A.t;
        A.v = 0;
        B.x = B.t;
        B.v = 0;
        renderPill(true);
        rafIdRef.current = null;
        return;
      }

      renderPill(true);
      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);
  };

  const updateTarget = (index: number, snap: boolean) => {
    if (index < 0) {
      stopLoop();
      renderPill(false);
      return;
    }
    const el = itemRefs.current[index];
    if (!el) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const targetA = el.offsetLeft;
    const targetB = el.offsetLeft + el.offsetWidth;
    const A = springA.current;
    const B = springB.current;

    const movingRight = targetA > A.x;
    A.t = targetA;
    B.t = targetB;

    if (movingRight) {
      tuneSpring(B, 620, 40, reduceMotion);
      tuneSpring(A, 170, 19, reduceMotion);
    } else {
      tuneSpring(A, 620, 40, reduceMotion);
      tuneSpring(B, 170, 19, reduceMotion);
    }

    if (snap || reduceMotion) {
      stopLoop();
      A.x = A.t;
      A.v = 0;
      B.x = B.t;
      B.v = 0;
      renderPill(true);
    } else {
      startLoop();
    }
  };

  useEffect(() => {
    const shouldSnap = prevIndexRef.current === -1 || activeIndex === -1;
    updateTarget(activeIndex, shouldSnap);
    prevIndexRef.current = activeIndex;
  }, [activeIndex, items.length]);

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;

    const resnap = () => {
      if (prevIndexRef.current >= 0) {
        updateTarget(prevIndexRef.current, true);
      }
    };

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(resnap);
      ro.observe(navEl);
    }

    if (document.fonts?.ready) {
      void document.fonts.ready.then(resnap);
    }

    return () => {
      ro?.disconnect();
      stopLoop();
    };
  }, []);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    setLocation(href);
  };

  return (
    <nav
      ref={navRef}
      role="tablist"
      aria-label="التنقل الرئيسي"
      className={cn(
        "relative inline-flex items-center p-1 rounded-full bg-secondary/85 border border-border-subtle select-none",
        className
      )}
    >
      <span
        ref={pillRef}
        aria-hidden="true"
        className="absolute left-0 top-1 bottom-1 rounded-full bg-primary will-change-[transform,width] pointer-events-none opacity-0"
      />
      {items.map((item, idx) => {
        const isActive = idx === activeIndex;
        return (
          <a
            key={item.href}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            href={item.href}
            role="tab"
            aria-selected={isActive}
            onClick={(e) => handleLinkClick(e, item.href)}
            className={cn(
              "relative z-10 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors duration-250 focus-ring",
              isActive
                ? "text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
