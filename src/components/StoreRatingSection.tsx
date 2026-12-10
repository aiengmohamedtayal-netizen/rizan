import React, { useEffect, useRef, useState } from "react";
import { Star, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/context/StoreContext";
import { formatDateArabic } from "@/lib/format";
import { cn } from "@/lib/utils";

export const STORE_REVIEW_PRODUCT_ID = "__store__";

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

const RATING_WORDS = [
  "اضغط على نجمة لتقييم متجر ريزان",
  "ضعيف",
  "مقبول",
  "جيد",
  "ممتاز",
  "رائع جداً!",
];

export function StoreRatingSection() {
  const { config, reviews, createReview } = useStore();
  const [selectedRating, setSelectedRating] = useState(0);
  const [customerName, setCustomerName] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const colRef = useRef<HTMLSpanElement | null>(null);

  const ratingRef = useRef(0);
  const wordSpring = useRef<SpringState>(createSpring(0, 260, 22));
  const starSprings = useRef(
    Array.from({ length: 5 }, () => ({
      f: createSpring(0, 300, 24),
      p: createSpring(1, 520, 13),
      lit: false,
    }))
  );
  const staggerTimers = useRef<number[]>([]);

  const lightStars = (n: number) => {
    wordSpring.current.t = n;
    staggerTimers.current.forEach((id) => window.clearTimeout(id));
    staggerTimers.current = [];

    starSprings.current.forEach((s, idx) => {
      const on = idx < n;
      if (on !== s.lit) {
        s.lit = on;
        const delay = on ? idx * 50 : 0;
        const tid = window.setTimeout(() => {
          s.f.t = s.lit ? 1 : 0;
          if (s.lit) {
            s.p.x = 0.7;
            s.p.v = 7;
          }
        }, delay);
        staggerTimers.current.push(tid);
      }
    });
  };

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
        stepSpring(wordSpring.current, subDt);
        starSprings.current.forEach((s) => {
          stepSpring(s.f, subDt);
          stepSpring(s.p, subDt);
        });
      }

      starSprings.current.forEach((s, idx) => {
        const f = clamp(s.f.x, 0, 1);
        const pathEl = pathRefs.current[idx];
        const svgEl = svgRefs.current[idx];
        if (pathEl) {
          pathEl.style.fill =
            f > 0.01
              ? `color-mix(in srgb, #ECA43B ${(f * 100).toFixed(1)}%, var(--secondary))`
              : "var(--secondary)";
        }
        if (svgEl) {
          svgEl.style.transform = reduceMotion
            ? "scale(1)"
            : `scale(${s.p.x.toFixed(4)})`;
        }
      });

      if (colRef.current) {
        colRef.current.style.transform = `translateY(${(
          -24 * wordSpring.current.x
        ).toFixed(2)}px)`;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      staggerTimers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const approvedStoreReviews = reviews.filter(
    (r) => r.productId === STORE_REVIEW_PRODUCT_ID && r.approved
  );

  const avgStoreRating =
    approvedStoreReviews.length > 0
      ? approvedStoreReviews.reduce((sum, r) => sum + r.rating, 0) /
        approvedStoreReviews.length
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRating === 0) {
      toast.error("يرجى اختيار عدد النجوم أولاً");
      return;
    }
    setSubmitting(true);
    try {
      await createReview({
        productId: STORE_REVIEW_PRODUCT_ID,
        customerName: customerName.trim() || "عميل ريزان",
        rating: selectedRating,
        comment:
          comment.trim() || RATING_WORDS[selectedRating] || "تجربة رائعة مع ريزان",
      });
      toast.success("شكراً لتقييمك لمتجر ريزان! سيظهر تقييمك بعد المراجعة.");
      setSelectedRating(0);
      ratingRef.current = 0;
      lightStars(0);
      setCustomerName("");
      setComment("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6">
      <div className="finance-card p-6 sm:p-10 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Interactive Spring Star Rating Card */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-1.5 text-center lg:text-right">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5 text-[#ECA43B]" />
                <span>رأيك يهمنا</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                قيّم متجر {config.storeName}
              </h2>
              <p className="text-sm text-muted-foreground">
                شاركنا انطباعك عن تجربتك معنا في اختيار العطور وجودة الخدمة
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="rounded-2xl bg-surface-subtle border border-border p-6 space-y-5 text-center"
            >
              <p className="text-base font-semibold text-foreground">
                كيف كانت تجربتك مع متجر {config.storeName}؟
              </p>

              {/* Stars row (LTR so 1..5 fills left-to-right smoothly) */}
              <div
                dir="ltr"
                role="radiogroup"
                aria-label="تقييم متجر ريزان"
                onPointerLeave={() => lightStars(ratingRef.current)}
                className="flex justify-center gap-1.5"
              >
                {[0, 1, 2, 3, 4].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    role="radio"
                    aria-checked={selectedRating === idx + 1}
                    aria-label={`${idx + 1} نجوم`}
                    onPointerEnter={() => lightStars(idx + 1)}
                    onClick={() => {
                      const next = idx + 1;
                      ratingRef.current = next;
                      setSelectedRating(next);
                      lightStars(next);
                    }}
                    className="h-11 w-11 p-0 border-0 bg-transparent cursor-pointer grid place-items-center focus-ring rounded-xl"
                  >
                    <svg
                      ref={(el) => {
                        svgRefs.current[idx] = el;
                      }}
                      viewBox="0 0 24 24"
                      className="h-9 w-9 will-change-transform"
                      aria-hidden="true"
                    >
                      <path
                        ref={(el) => {
                          pathRefs.current[idx] = el;
                        }}
                        d="M12 3.2l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.6l-5.3 2.9 1.1-5.9-4.4-4.1 6-.8z"
                        style={{ fill: "var(--secondary)" }}
                      />
                    </svg>
                  </button>
                ))}
              </div>

              {/* Rolling Arabic word indicator */}
              <div className="h-6 overflow-hidden">
                <span
                  ref={colRef}
                  className="flex flex-col will-change-transform"
                >
                  {RATING_WORDS.map((word, idx) => (
                    <b
                      key={idx}
                      className="block h-6 leading-6 text-sm font-semibold text-primary"
                    >
                      {word}
                    </b>
                  ))}
                </span>
              </div>

              {selectedRating > 0 && (
                <div className="space-y-3 pt-2 text-right">
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="اسمك (اختياري)"
                  />
                  <Textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="اكتب ملاحظة أو رأيك باختصار (اختياري)..."
                    className="min-h-[72px]"
                  />
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? "جاري الإرسال..." : "إرسال التقييم"}
                  </Button>
                </div>
              )}
            </form>
          </div>

          {/* Approved Store Reviews Summary */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-foreground">
                آراء عملاء {config.storeName}
              </h3>
              {avgStoreRating !== null && (
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
                  <Star className="h-4 w-4 text-[#ECA43B] fill-current" />
                  <span className="finance-numbers">
                    {avgStoreRating.toFixed(1)}
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">
                    ({approvedStoreReviews.length} تقييم)
                  </span>
                </div>
              )}
            </div>

            {approvedStoreReviews.length === 0 ? (
              <div className="finance-card-soft p-8 text-center space-y-2">
                <div className="flex justify-center gap-1 text-[#ECA43B]">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="h-4 w-4 fill-current opacity-85" />
                  ))}
                </div>
                <p className="text-sm font-semibold text-foreground">
                  كن أول من يقيّم متجر {config.storeName}
                </p>
                <p className="text-xs text-muted-foreground">
                  اختر تقييمك من النجوم المجاورة وستظهر آراء العملاء المعتمدة هنا.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pl-1">
                {approvedStoreReviews.slice(0, 5).map((rev) => (
                  <div
                    key={rev.id}
                    className="finance-card-soft p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {rev.customerName}
                      </span>
                      <div className="flex items-center gap-0.5 text-[#ECA43B]">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={cn(
                              "h-3.5 w-3.5",
                              star <= rev.rating
                                ? "fill-current"
                                : "text-muted-foreground/30"
                            )}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {rev.comment}
                    </p>
                    <p className="text-[11px] text-muted-foreground/75">
                      {formatDateArabic(rev.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
