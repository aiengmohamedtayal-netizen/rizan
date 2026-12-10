import React, { useEffect, useRef } from "react";
import { useLocation } from "wouter";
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

function isSettled(s: SpringState): boolean {
  return Math.abs(s.x - s.t) < 0.04 && Math.abs(s.v) < 0.04;
}

interface MagneticButtonProps {
  href: string;
  children: React.ReactNode;
  className?: string;
}

export function MagneticButton({
  href,
  children,
  className,
}: MagneticButtonProps) {
  const [, setLocation] = useLocation();
  const btnRef = useRef<HTMLAnchorElement | null>(null);
  const lblRef = useRef<HTMLSpanElement | null>(null);

  const bx = useRef(createSpring(0, 170, 13));
  const by = useRef(createSpring(0, 170, 13));
  const lx = useRef(createSpring(0, 220, 15));
  const ly = useRef(createSpring(0, 220, 15));
  const sc = useRef(createSpring(1, 400, 18));
  const pressedRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduceMotion) return;

    const R = 130;

    const render = () => {
      if (btnRef.current) {
        btnRef.current.style.transform = `translate(${bx.current.x.toFixed(
          2
        )}px, ${by.current.x.toFixed(2)}px) scale(${sc.current.x.toFixed(4)})`;
      }
      if (lblRef.current) {
        lblRef.current.style.transform = `translate(${lx.current.x.toFixed(
          2
        )}px, ${ly.current.x.toFixed(2)}px)`;
      }
    };

    const startLoop = () => {
      if (rafRef.current !== null) return;
      let last = performance.now();

      const tick = (now: number) => {
        const dt = Math.min((now - last) / 1000, 1 / 30);
        last = now;
        const springs = [
          bx.current,
          by.current,
          lx.current,
          ly.current,
          sc.current,
        ];
        const sub = 4;
        for (let k = 0; k < sub; k++) {
          springs.forEach((s) => stepSpring(s, dt / sub));
        }

        if (springs.every(isSettled)) {
          springs.forEach((s) => {
            s.x = s.t;
            s.v = 0;
          });
          render();
          rafRef.current = null;
          return;
        }

        render();
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      const el = btnRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      // Compute center relative to resting position by subtracting current offset
      const cx = rect.left + rect.width / 2 - bx.current.x;
      const cy = rect.top + rect.height / 2 - by.current.x;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const d = Math.hypot(dx, dy);
      const pull = d < R ? 1 - (d / R) * 0.35 : 0;

      bx.current.t = dx * 0.32 * pull;
      by.current.t = dy * 0.38 * pull;
      lx.current.t = dx * 0.14 * pull;
      ly.current.t = dy * 0.18 * pull;
      if (!pressedRef.current) {
        sc.current.t = 1 + 0.06 * pull;
      }
      startLoop();
    };

    const onPointerLeaveWindow = () => {
      bx.current.t = 0;
      by.current.t = 0;
      lx.current.t = 0;
      ly.current.t = 0;
      if (!pressedRef.current) sc.current.t = 1;
      startLoop();
    };

    const onPointerDown = () => {
      pressedRef.current = true;
      sc.current.t = 0.94;
      startLoop();
    };

    const onPointerUp = () => {
      if (!pressedRef.current) return;
      pressedRef.current = false;
      sc.current.t = 1;
      sc.current.v = 3;
      startLoop();
    };

    const el = btnRef.current;
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeaveWindow);
    el?.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeaveWindow);
      el?.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    setLocation(href);
  };

  return (
    <a
      ref={btnRef}
      href={href}
      onClick={handleClick}
      className={cn(
        "inline-flex items-center justify-center h-12 px-7 rounded-full bg-primary text-primary-foreground hover:bg-[var(--primary-hover)] text-base font-semibold cursor-pointer select-none will-change-transform focus-ring transition-colors",
        className
      )}
    >
      <span
        ref={lblRef}
        className="inline-flex items-center gap-2 whitespace-nowrap will-change-transform"
      >
        {children}
      </span>
    </a>
  );
}
