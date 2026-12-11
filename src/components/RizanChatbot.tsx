import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Sparkles,
  X,
  RotateCcw,
  ArrowLeft,
  MessageSquare,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/context/StoreContext";
import { MoneyDisplay } from "@/components/MoneyDisplay";
import {
  askRizanAssistant,
  type ChatTurn,
} from "@/services/chatbotService";
import type { PerfumeProduct } from "@/types/store";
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

interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  text: string;
  thinking?: boolean;
  streaming?: boolean;
  stopped?: boolean;
  products?: PerfumeProduct[];
}

const QUICK_PROMPTS = [
  "رشّحلي عطر صيفي منعش",
  "عايز بوكس هدية فاخر",
  "إيه أسعار العطور المتاحة؟",
  "تفاصيل الشحن المجاني",
];

/**
 * Streaming Reply Bubble — opens from a compact shimmering "جاري التفكير..." pill
 * and expands on width/height springs while words arrive one by one with rise + blur-to-sharp springs.
 */
function StreamingReplyBubble({
  message,
  currency,
  onStreamDone,
  onNavigate,
}: {
  message: ChatMessageItem;
  currency: string;
  onStreamDone?: (id: string) => void;
  onNavigate: () => void;
}) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const thinkRef = useRef<HTMLSpanElement | null>(null);
  const textRef = useRef<HTMLParagraphElement | null>(null);
  const [showProducts, setShowProducts] = useState(!message.streaming && !message.thinking);

  useEffect(() => {
    if (!message.streaming && !message.thinking) {
      setShowProducts(true);
      return;
    }
    if (message.thinking) {
      setShowProducts(false);
      return;
    }

    const box = boxRef.current;
    const textEl = textRef.current;
    const thinkEl = thinkRef.current;
    if (!box || !textEl) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const PAD_X = 14;
    const PAD_Y = 10;
    const maxW = Math.max(220, (box.parentElement?.clientWidth || 320) * 0.92);

    textEl.innerHTML = "";
    textEl.style.width = `${maxW - PAD_X * 2}px`;

    const tokens = message.text.split(/\s+/).filter(Boolean);
    const wordItems = tokens.map((w, idx, arr) => {
      const span = document.createElement("span");
      span.className = "inline-block will-change-[transform,opacity,filter]";
      span.textContent = w;
      span.style.opacity = reduceMotion ? "1" : "0";
      textEl.appendChild(span);
      if (idx < arr.length - 1) textEl.append(" ");
      return { el: span, s: createSpring(reduceMotion ? 1 : 0, 340, 26), on: reduceMotion };
    });

    const W = createSpring(
      Math.max(120, (thinkEl?.offsetWidth || 96) + PAD_X * 2),
      260,
      26
    );
    const H = createSpring(40, 260, 26);
    const T = createSpring(1, 300, 30);

    if (reduceMotion) {
      W.x = W.t = maxW;
      H.x = H.t = textEl.offsetTop + textEl.scrollHeight + PAD_Y;
      T.x = T.t = 0;
      box.style.width = `${W.x}px`;
      box.style.height = "auto";
      if (thinkEl) thinkEl.style.opacity = "0";
      setShowProducts(true);
      onStreamDone?.(message.id);
      return;
    }

    T.t = 0;
    W.t = maxW;

    const timers: number[] = [];
    wordItems.forEach((w, idx) => {
      const tid = window.setTimeout(() => {
        w.on = true;
        w.s.t = 1;
        H.t = Math.max(40, textEl.offsetTop + w.el.offsetTop + w.el.offsetHeight + PAD_Y);
      }, idx * 55);
      timers.push(tid);
    });

    const doneTimer = window.setTimeout(() => {
      setShowProducts(true);
      onStreamDone?.(message.id);
    }, wordItems.length * 55 + 320);
    timers.push(doneTimer);

    let rafId = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;

      const sub = 4;
      for (let k = 0; k < sub; k++) {
        const subDt = dt / sub;
        stepSpring(W, subDt);
        stepSpring(H, subDt);
        stepSpring(T, subDt);
        wordItems.forEach((w) => stepSpring(w.s, subDt));
      }

      box.style.width = `${Math.max(110, W.x).toFixed(2)}px`;
      box.style.height = `${Math.max(40, H.x).toFixed(2)}px`;
      if (thinkEl) thinkEl.style.opacity = clamp(T.x, 0, 1).toFixed(3);

      wordItems.forEach((w) => {
        if (!w.on) return;
        const v = clamp(w.s.x, 0, 1.2);
        w.el.style.opacity = clamp(v, 0, 1).toFixed(3);
        w.el.style.transform = `translateY(${((1 - w.s.x) * 6).toFixed(2)}px)`;
        w.el.style.filter =
          v < 0.98 ? `blur(${((1 - clamp(v, 0, 1)) * 4).toFixed(2)}px)` : "none";
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [message.id, message.thinking, message.streaming, message.text]);

  if (message.thinking) {
    return (
      <div className="self-start rounded-[20px] bg-secondary/90 border border-border-subtle px-3.5 py-2.5 text-sm">
        <span className="chatbot-shimmer font-medium whitespace-nowrap">
          جاري التفكير...
        </span>
      </div>
    );
  }

  return (
    <div className="self-start max-w-[92%] space-y-2 w-full flex flex-col items-start">
      {message.streaming ? (
        <div
          ref={boxRef}
          className="relative overflow-hidden rounded-[20px] bg-secondary/85 border border-border-subtle text-foreground text-sm leading-6"
          style={{ minHeight: "40px" }}
        >
          <span
            ref={thinkRef}
            className="chatbot-shimmer absolute right-3.5 top-2.5 font-medium whitespace-nowrap pointer-events-none"
          >
            جاري التفكير...
          </span>
          <p ref={textRef} className="absolute right-3.5 top-2.5 m-0 text-right" />
        </div>
      ) : (
        <div className="rounded-[20px] bg-secondary/85 border border-border-subtle px-3.5 py-2.5 text-sm leading-6 text-foreground whitespace-pre-line">
          {message.text}
          {message.stopped && (
            <span className="block text-[11px] text-muted-foreground mt-1">
              (تم إيقاف الإجابة)
            </span>
          )}
        </div>
      )}

      {showProducts && message.products && message.products.length > 0 && (
        <div className="w-full space-y-1.5 pt-0.5">
          {message.products.map((prod) => {
            const minPrice =
              prod.variants.length > 0
                ? Math.min(...prod.variants.map((v) => v.price))
                : 0;
            return (
              <Link
                key={prod.id}
                href={`/product/${prod.id}`}
                onClick={onNavigate}
                className="flex items-center justify-between gap-2.5 rounded-xl border border-border bg-card p-2 hover:border-primary transition-colors pressable"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-10 w-10 rounded-lg overflow-hidden bg-surface-subtle border border-border-subtle shrink-0">
                    {prod.mainImage ? (
                      <img
                        src={prod.mainImage}
                        alt={prod.name}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 text-right">
                    <p className="text-xs font-bold text-foreground truncate">
                      {prod.name}
                    </p>
                    <MoneyDisplay
                      amount={minPrice}
                      currency={currency}
                      className="text-[11px] font-semibold text-primary"
                    />
                  </div>
                </div>
                <ArrowLeft className="h-3.5 w-3.5 text-primary shrink-0" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Spring Prompt Box — field height grows on a spring, status line opens smoothly above,
 * and Send arrow morphs into a Stop square while answering.
 */
function SpringPromptBox({
  busy,
  statusKind,
  statusLabel,
  onSend,
  onStop,
}: {
  busy: boolean;
  statusKind: "idle" | "think" | "done";
  statusLabel: string;
  onSend: (text: string) => void;
  onStop: () => void;
}) {
  const [value, setValue] = useState("");
  const fieldRef = useRef<HTMLTextAreaElement | null>(null);
  const statusRef = useRef<HTMLDivElement | null>(null);
  const arrowRef = useRef<HTMLSpanElement | null>(null);
  const stopRef = useRef<HTMLSpanElement | null>(null);

  const H = useRef(createSpring(22, 420, 34));
  const SH = useRef(createSpring(0, 380, 30));
  const M = useRef(createSpring(0, 520, 30));

  useEffect(() => {
    M.current.t = busy ? 1 : 0;
  }, [busy]);

  useEffect(() => {
    SH.current.t = statusKind === "idle" ? 0 : 1;
  }, [statusKind]);

  useEffect(() => {
    const el = fieldRef.current;
    if (!el) return;
    el.style.height = "auto";
    H.current.t = Math.max(22, Math.min(el.scrollHeight, 88));
    el.style.height = `${H.current.x}px`;
  }, [value]);

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;

      const sub = 4;
      for (let k = 0; k < sub; k++) {
        const subDt = dt / sub;
        stepSpring(H.current, subDt);
        stepSpring(SH.current, subDt);
        stepSpring(M.current, subDt);
      }

      if (fieldRef.current) {
        fieldRef.current.style.height = `${Math.max(22, H.current.x).toFixed(2)}px`;
      }
      if (statusRef.current) {
        const o = clamp(SH.current.x, 0, 1);
        statusRef.current.style.height = `${(Math.max(0, SH.current.x) * 26).toFixed(2)}px`;
        statusRef.current.style.opacity = o.toFixed(3);
      }
      const m = clamp(M.current.x, 0, 1.2);
      if (arrowRef.current) {
        arrowRef.current.style.transform = `scale(${Math.max(0, 1 - m)}) rotate(${m * 90}deg)`;
      }
      if (stopRef.current) {
        stopRef.current.style.transform = `scale(${Math.max(0, m)})`;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const triggerSend = () => {
    const trimmed = value.trim();
    if (!trimmed || busy) return;
    setValue("");
    onSend(trimmed);
  };

  const isReady = busy || Boolean(value.trim());

  return (
    <div className="rounded-[22px] bg-surface-subtle border border-border px-3.5 py-2.5">
      <div
        ref={statusRef}
        aria-live="polite"
        className="flex items-center gap-2 overflow-hidden text-xs font-medium text-muted-foreground"
        style={{ height: 0, opacity: 0 }}
      >
        <span
          className={cn(
            "h-2 w-2 rounded-full shrink-0 transition-colors",
            statusKind === "think"
              ? "bg-primary chatbot-pulse"
              : "bg-success"
          )}
        />
        <span
          className={cn(
            statusKind === "think" ? "chatbot-shimmer" : "text-foreground"
          )}
        >
          {statusLabel}
        </span>
      </div>

      <div className="flex items-end gap-2.5">
        <textarea
          ref={fieldRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (!busy) triggerSend();
            }
          }}
          placeholder="اسأل عن أي عطر أو سعر أو حالة طلب..."
          aria-label="رسالتك لمساعد ريزان"
          className="flex-1 min-w-0 mb-1 border-0 outline-none resize-none overflow-hidden bg-transparent text-sm leading-[22px] text-foreground placeholder:text-muted-foreground"
          style={{ height: "22px" }}
        />

        <button
          type="button"
          onClick={() => (busy ? onStop() : triggerSend())}
          aria-label={busy ? "إيقاف" : "إرسال"}
          className={cn(
            "relative h-8 w-8 rounded-full shrink-0 border-0 cursor-pointer transition-colors focus-ring",
            isReady
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-muted-foreground"
          )}
        >
          <span
            ref={arrowRef}
            className="absolute inset-0 grid place-items-center will-change-transform"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </span>
          <span
            ref={stopRef}
            className="absolute inset-0 grid place-items-center will-change-transform"
            style={{ transform: "scale(0)" }}
          >
            <span className="h-2.5 w-2.5 rounded-[2.5px] bg-current" />
          </span>
        </button>
      </div>
    </div>
  );
}

export function RizanChatbot() {
  const { config, products, orders } = useStore();
  const [location] = useLocation();
  const isProductPage = location.startsWith("/product/");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusKind, setStatusKind] = useState<"idle" | "think" | "done">("idle");
  const [statusLabel, setStatusLabel] = useState("جاري التفكير...");
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    {
      id: "welcome",
      role: "assistant",
      text: `أهلاً بك في ${config.storeName}! أنا مساعدك العطري — اسألني عن أي عطر، أو اطلب ترشيحاً حسب ذوقك، أو أدخل رقم طلبك لمتابعته.`,
    },
  ]);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const hideStatusTimer = useRef<number | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const clearHideTimer = () => {
    if (hideStatusTimer.current !== null) {
      window.clearTimeout(hideStatusTimer.current);
      hideStatusTimer.current = null;
    }
  };

  const scheduleHideStatus = () => {
    clearHideTimer();
    hideStatusTimer.current = window.setTimeout(() => {
      setStatusKind("idle");
    }, 1800);
  };

  const handleSend = async (promptText: string) => {
    clearHideTimer();
    const userMsgId = `u_${Date.now()}`;
    const aiMsgId = `a_${Date.now() + 1}`;

    const history: ChatTurn[] = messages
      .filter((m) => !m.thinking)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", text: promptText },
      { id: aiMsgId, role: "assistant", text: "", thinking: true },
    ]);

    setBusy(true);
    setStatusKind("think");
    setStatusLabel("جاري التفكير...");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const reply = await askRizanAssistant(
        promptText,
        history,
        { config, products, orders },
        controller.signal
      );

      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiMsgId
            ? {
                ...m,
                text: reply.text,
                thinking: false,
                streaming: true,
                products: reply.matchedProducts,
              }
            : m
        )
      );
      setStatusLabel("جاري كتابة الإجابة...");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setMessages((prev) => prev.filter((m) => m.id !== aiMsgId));
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? {
                  ...m,
                  text: "عذراً، حدث خطأ مؤقت. حاول إرسال سؤالك مرة أخرى.",
                  thinking: false,
                  streaming: false,
                }
              : m
          )
        );
      }
      setBusy(false);
      setStatusKind("done");
      setStatusLabel("تم الإيقاف");
      scheduleHideStatus();
    }
  };

  const handleStreamDone = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, streaming: false } : m))
    );
    setBusy(false);
    setStatusKind("done");
    setStatusLabel("تمت الإجابة");
    scheduleHideStatus();
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setMessages((prev) =>
      prev
        .filter((m) => !m.thinking)
        .map((m) =>
          m.streaming ? { ...m, streaming: false, stopped: true } : m
        )
    );
    setBusy(false);
    setStatusKind("done");
    setStatusLabel("تم الإيقاف");
    scheduleHideStatus();
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setBusy(false);
    setStatusKind("idle");
    setMessages([
      {
        id: `welcome_${Date.now()}`,
        role: "assistant",
        text: `أهلاً بك في ${config.storeName}! أنا مساعدك العطري — اسألني عن أي عطر، أو اطلب ترشيحاً حسب ذوقك، أو أدخل رقم طلبك لمتابعته.`,
      },
    ]);
  };

  return (
    <>
      {/* Floating Chat Launcher Button */}
      <div
        className={cn(
          "fixed lg:bottom-6 right-4 sm:right-6 z-50 transition-all",
          isProductPage
            ? "bottom-[calc(8.75rem+env(safe-area-inset-bottom))]"
            : "bottom-[calc(4.75rem+env(safe-area-inset-bottom))]"
        )}
      >
        <AnimatePresence>
          {!open && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.85, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 12 }}
              transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
              onClick={() => setOpen(true)}
              title={`مساعد ${config.storeName}`}
              className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-primary text-primary-foreground hover:bg-[var(--primary-hover)] shadow-lg flex items-center justify-center pressable focus-ring cursor-pointer border border-[#ECA43B]/40"
              aria-label={`فتح مساعد ${config.storeName} الذكي`}
            >
              <Sparkles className="h-5 w-5 sm:h-6 sm:w-6 text-[#ECA43B]" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Chat Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
            className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[400px] h-[min(560px,calc(100dvh-6.5rem-env(safe-area-inset-bottom)))] sm:h-[min(560px,calc(100dvh-3rem))] max-h-[calc(100dvh-6rem)] finance-card flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="px-4 py-3.5 bg-primary text-primary-foreground flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                  <MessageSquare className="h-4 w-4 text-[#ECA43B]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold leading-tight truncate">
                    مساعد {config.storeName} العطري
                  </h3>
                  <p className="text-[11px] opacity-85 flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#ECA43B]" />
                    <span>متصل بالمساعد الذكي</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleReset}
                  title="محادثة جديدة"
                  aria-label="محادثة جديدة"
                  className="h-8 w-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title="إغلاق"
                  aria-label="إغلاق المحادثة"
                  className="h-8 w-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages Thread */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-3 flex flex-col"
              aria-live="polite"
            >
              {messages.map((msg) =>
                msg.role === "user" ? (
                  <div
                    key={msg.id}
                    className="self-end max-w-[85%] rounded-[20px] bg-primary text-primary-foreground px-3.5 py-2 text-sm font-medium leading-6"
                  >
                    {msg.text}
                  </div>
                ) : (
                  <StreamingReplyBubble
                    key={msg.id}
                    message={msg}
                    currency={config.currency}
                    onStreamDone={handleStreamDone}
                    onNavigate={() => setOpen(false)}
                  />
                )
              )}
            </div>

            {/* Quick Suggestion Chips */}
            {messages.length <= 2 && !busy && (
              <div className="px-4 pb-2 flex flex-wrap gap-1.5 shrink-0">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-surface-subtle border border-border text-muted-foreground hover:text-foreground hover:border-primary transition-colors pressable cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Spring Prompt Box */}
            <div className="p-3 border-t border-border-subtle bg-card shrink-0">
              <SpringPromptBox
                busy={busy}
                statusKind={statusKind}
                statusLabel={statusLabel}
                onSend={handleSend}
                onStop={handleStop}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
