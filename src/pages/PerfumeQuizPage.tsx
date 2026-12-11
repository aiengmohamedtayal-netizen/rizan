import { useMemo, useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Sparkles, RotateCcw, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/context/StoreContext";
import type { PerfumeProduct } from "@/types/store";
import { cn } from "@/lib/utils";

type OccasionChoice = "day" | "night" | "gift" | "all";
type FamilyChoice = "tobacco" | "fresh" | "oud" | "variety";
type IntensityChoice = "strong" | "balanced" | "box";

export function PerfumeQuizPage() {
  const { products } = useStore();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [occasion, setOccasion] = useState<OccasionChoice | null>(null);
  const [family, setFamily] = useState<FamilyChoice | null>(null);
  const [intensity, setIntensity] = useState<IntensityChoice | null>(null);

  const publishedProducts = useMemo(
    () => products.filter((p) => p.published),
    [products]
  );

  const recommendations = useMemo(() => {
    if (step !== 4) return [];

    const scoreProduct = (p: PerfumeProduct): number => {
      let score = 45;
      const perf = p.performance;
      const isBox =
        p.categoryId === "cat_boxes" || p.name.includes("بوكس");
      const text = `${p.name} ${p.subtitle} ${p.description} ${p.notes.top.join(" ")} ${p.notes.heart.join(" ")} ${p.notes.base.join(" ")}`;

      if (occasion === "day") {
        if (perf?.timeOfDay === "day" || perf?.season === "summer") score += 25;
        if (perf?.timeOfDay === "both") score += 12;
      } else if (occasion === "night") {
        if (perf?.timeOfDay === "night" || perf?.season === "winter") score += 25;
        if (p.concentration === "Extrait de Parfum") score += 15;
      } else if (occasion === "gift") {
        if (isBox) score += 32;
        if (p.featured) score += 10;
      } else if (occasion === "all") {
        if (perf?.timeOfDay === "both" || perf?.season === "all") score += 22;
      }

      if (family === "tobacco") {
        if (perf?.scentFamily === "tobacco" || text.includes("توباكو") || text.includes("تبغ")) {
          score += 32;
        }
      } else if (family === "fresh") {
        if (perf?.scentFamily === "fresh" || text.includes("بحر") || text.includes("بريز") || text.includes("حمضيات")) {
          score += 32;
        }
      } else if (family === "oud") {
        if (perf?.scentFamily === "oud" || perf?.scentFamily === "amber" || text.includes("عود")) {
          score += 28;
        }
      } else if (family === "variety") {
        if (isBox) score += 30;
      }

      if (intensity === "strong") {
        if ((perf?.longevity ?? 3) >= 5 || p.concentration === "Extrait de Parfum") {
          score += 20;
        }
      } else if (intensity === "balanced") {
        if (p.concentration === "Eau de Parfum") score += 15;
      } else if (intensity === "box") {
        if (isBox) score += 25;
      }

      return Math.min(99, score);
    };

    return publishedProducts
      .map((product) => ({
        product,
        matchPercent: scoreProduct(product),
      }))
      .sort((a, b) => b.matchPercent - a.matchPercent)
      .slice(0, 4);
  }, [step, occasion, family, intensity, publishedProducts]);

  const resetQuiz = () => {
    setStep(1);
    setOccasion(null);
    setFamily(null);
    setIntensity(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-secondary/80 text-primary text-xs font-medium border border-border">
          <Sparkles className="h-3.5 w-3.5 text-[#ECA43B]" />
          <span>مساعد اختيار العطر</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
          اكتشف عطرك المثالي
        </h1>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          أجب على 3 أسئلة سريعة لنرشّح لك أنسب العطور أو البوكسات من متجرنا
        </p>
      </div>

      {step <= 3 && (
        <div className="finance-card p-4 sm:p-8 space-y-6 max-w-2xl mx-auto">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              السؤال <span className="finance-numbers font-bold text-foreground">{step}</span> من{" "}
              <span className="finance-numbers">3</span>
            </span>
            <div className="flex gap-1.5">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className={cn(
                    "h-2 w-8 rounded-full transition-colors",
                    n <= step ? "bg-primary" : "bg-secondary"
                  )}
                />
              ))}
            </div>
          </div>

          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <h2 className="text-lg font-bold text-foreground">
                متى وأين تخطط لاستخدام العطر؟
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: "day" as const, title: "نهاري / عملي", sub: "انتعاش وحيوية طوال اليوم" },
                  { id: "night" as const, title: "مسائي ومناسبات", sub: "حضور فاخر وأنيق" },
                  { id: "gift" as const, title: "هدية لشخص عزيز", sub: "بوكس متكامل وتقديم راقٍ" },
                  { id: "all" as const, title: "استخدام يومي مرن", sub: "يناسب الصباح والمساء" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setOccasion(opt.id);
                      setStep(2);
                    }}
                    className="finance-card-soft p-4 min-h-[44px] text-right hover:border-primary transition-colors pressable cursor-pointer space-y-1"
                  >
                    <p className="font-bold text-sm text-foreground">{opt.title}</p>
                    <p className="text-xs text-muted-foreground">{opt.sub}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <h2 className="text-lg font-bold text-foreground">
                ما هي العائلة العطرية الأقرب لذوقك؟
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: "tobacco" as const, title: "تبغ وتوابل دافئة", sub: "عمق ورصانة وفخامة داكنة" },
                  { id: "fresh" as const, title: "انتعاش بحري وحمضيات", sub: "خفة وصفاء وإشراق صيفي" },
                  { id: "oud" as const, title: "عود وعنبر شرقي", sub: "أصالة عربية وثبات يدوم" },
                  { id: "variety" as const, title: "تنوع عدة عطور معاً", sub: "تجربة أكثر من نوتة في بوكس" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setFamily(opt.id);
                      setStep(3);
                    }}
                    className="finance-card-soft p-4 min-h-[44px] text-right hover:border-primary transition-colors pressable cursor-pointer space-y-1"
                  >
                    <p className="font-bold text-sm text-foreground">{opt.title}</p>
                    <p className="text-xs text-muted-foreground">{opt.sub}</p>
                  </button>
                ))}
              </div>
              <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                رجوع
              </Button>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <h2 className="text-lg font-bold text-foreground">
                ما مستوى الثبات والشكل المفضل لك؟
              </h2>
              <div className="grid grid-cols-1 gap-3">
                {[
                  { id: "strong" as const, title: "تركيز عالٍ وثبات وفوحان قوي", sub: "مناسب لعشاق Extrait de Parfum" },
                  { id: "balanced" as const, title: "توازن أنيق وفوحان مريح", sub: "مثالي للاستخدام اليومي" },
                  { id: "box" as const, title: "بوكس فاخر متكامل", sub: "للاقتناء أو الإهداء بأفضل قيمة" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setIntensity(opt.id);
                      setStep(4);
                    }}
                    className="finance-card-soft p-4 min-h-[44px] text-right hover:border-primary transition-colors pressable cursor-pointer space-y-1"
                  >
                    <p className="font-bold text-sm text-foreground">{opt.title}</p>
                    <p className="text-xs text-muted-foreground">{opt.sub}</p>
                  </button>
                ))}
              </div>
              <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
                رجوع
              </Button>
            </motion.div>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 finance-card p-5">
            <div>
              <h2 className="text-lg font-bold text-foreground">
                أفضل الترشيحات المناسبة لذوقك
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                تم ترتيب العطور المتاحة حسب نسبة تطابقها مع اختياراتك
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={resetQuiz}>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إعادة الاختبار</span>
              </Button>
              <Button asChild size="sm">
                <Link href="/shop">
                  <span>تصفح المتجر</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>

          {recommendations.length === 0 ? (
            <div className="finance-card p-10 text-center text-sm text-muted-foreground">
              لا توجد عطور منشورة حالياً لعرض الترشيحات.
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {recommendations.map(({ product, matchPercent }) => (
                <div key={product.id} className="space-y-2">
                  <div className="flex justify-center">
                    <Badge variant="default" className="gap-1">
                      <Sparkles className="h-3 w-3 text-[#ECA43B]" />
                      <span>
                        تطابق <span className="finance-numbers">{matchPercent}%</span>
                      </span>
                    </Badge>
                  </div>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
