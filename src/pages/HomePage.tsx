import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Sparkles,
  Layers,
  PackageOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/ProductCard";
import { StoreRatingSection } from "@/components/StoreRatingSection";
import { NewsletterSection } from "@/components/NewsletterSection";
import { MagneticButton } from "@/components/MagneticButton";
import { ProductGridSkeleton } from "@/components/LoadingSkeletons";
import { useStore } from "@/context/StoreContext";

export function HomePage() {
  const { isLoading, config, categories, products } = useStore();

  const visibleCategories = [...categories]
    .filter((c) => c.visible)
    .sort((a, b) => a.order - b.order);

  const publishedProducts = products.filter((p) => p.published);
  const featuredProducts = publishedProducts.filter((p) => p.featured);
  const showcaseProducts =
    featuredProducts.length > 0
      ? featuredProducts.slice(0, 8)
      : publishedProducts.slice(0, 8);

  const heroVisual = config.heroImage || "/images/rizan-hero.webp";

  return (
    <div className="space-y-16 pb-8">
      {/* Hero Section */}
      <section className="relative border-b border-border bg-background overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
              className="lg:col-span-7 space-y-6 text-right"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-secondary/80 text-primary dark:bg-[#9EC9B8]/15 dark:text-[#9EC9B8] text-xs font-medium border border-border">
                <Sparkles className="h-3.5 w-3.5 text-[#ECA43B]" />
                <span>{config.tagline || config.storeName}</span>
              </div>

              <h1 className="text-2xl min-[380px]:text-3xl sm:text-4xl lg:text-5xl font-bold leading-[1.3] sm:leading-[1.2] text-foreground">
                {config.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
                {config.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <MagneticButton href="/shop">
                  <span>{config.heroPrimaryCta || "تصفح المتجر"}</span>
                  <ArrowLeft className="h-4 w-4" />
                </MagneticButton>

                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="h-12 px-6 rounded-full bg-background border-primary text-foreground hover:bg-secondary/60"
                >
                  <a href="#brand-story">
                    <span>{config.heroSecondaryCta || "قصة الدار"}</span>
                  </a>
                </Button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
              className="lg:col-span-5"
            >
              <div className="rounded-2xl overflow-hidden aspect-[4/5] border border-border bg-surface-subtle">
                <img
                  src={heroVisual}
                  alt={config.storeName}
                  className="h-full w-full object-cover object-bottom"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground">الأقسام العطرية</h2>
            <p className="text-sm text-muted-foreground mt-1">
              استكشف العائلات والتصنيفات المضافة في المتجر
            </p>
          </div>
          {visibleCategories.length > 0 && (
            <Link
              href="/shop"
              className="text-sm text-primary hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          )}
        </div>

        {visibleCategories.length === 0 ? (
          <div className="finance-card-soft p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-right">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground shrink-0">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  لا توجد أقسام متاحة حالياً
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  ترقبوا أحدث التشكيلات والأقسام العطرية قريباً.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {visibleCategories.map((cat) => {
              const count = publishedProducts.filter(
                (p) => p.categoryId === cat.id
              ).length;
              return (
                <Link
                  key={cat.id}
                  href={`/shop?category=${encodeURIComponent(cat.id)}`}
                  className="finance-card p-3.5 sm:p-5 pressable focus-ring hover:border-ring/60 transition-colors flex flex-col justify-between gap-2.5 sm:gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-foreground">
                        {cat.name}
                      </h3>
                      <span className="finance-numbers text-xs px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground">
                        {count}
                      </span>
                    </div>
                    {cat.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {cat.description}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-primary inline-flex items-center gap-1">
                    <span>استكشاف القسم</span>
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Featured / Latest Perfumes */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground">
              {featuredProducts.length > 0 ? "العطور المختارة" : "أحدث العطور"}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              مجموعة العطور المتوفرة حالياً في {config.storeName}
            </p>
          </div>
          {publishedProducts.length > 0 && (
            <Button asChild variant="outline" size="sm">
              <Link href="/shop">
                <span>جميع العطور</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
          )}
        </div>

        {isLoading && showcaseProducts.length === 0 ? (
          <ProductGridSkeleton count={4} />
        ) : showcaseProducts.length === 0 ? (
          <div className="finance-card p-10 sm:p-14 text-center flex flex-col items-center justify-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center text-primary">
              <PackageOpen className="h-8 w-8" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <h3 className="text-lg font-bold text-foreground">
                لا توجد عطور متاحة حالياً
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                نعمل على تجهيز أحدث الإصدارات العطرية قريباً.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {showcaseProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Perfume Quiz CTA Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="finance-card p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 bg-secondary/45">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5 text-[#ECA43B]" />
              <span>تجربة اختيار ذكية</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">
              محتار بين العطور؟ اكتشف عطرك المثالي في 30 ثانية
            </h2>
            <p className="text-sm text-muted-foreground">
              أجب على 3 أسئلة بسيطة حول مناسبتك وذوقك العطري وسنرشّح لك أنسب العطور والبوكسات فوراً.
            </p>
          </div>
          <Button asChild size="lg" className="shrink-0">
            <Link href="/quiz">
              <span>ابدأ اختبار العطر</span>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Brand Story / Craftsmanship Strip */}
      <section id="brand-story" className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="finance-card p-6 sm:p-10 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-2">
              <span className="text-xs font-medium text-primary">
                عن {config.storeName}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                {config.storyTitle}
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
              <p>{config.storyParagraph1}</p>
              {config.storyParagraph2 && <p>{config.storyParagraph2}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-border-subtle">
            {config.storyHighlights.map((item, idx) => (
              <div key={idx} className="finance-card-soft p-5 space-y-1.5">
                <div className="finance-numbers text-xs text-primary font-semibold">
                  0{idx + 1}
                </div>
                <h3 className="text-base font-bold text-foreground">
                  {item.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Rate Rizan Store Section */}
      <StoreRatingSection />

      {/* Springy Email Offers & New Products Section */}
      <NewsletterSection />
    </div>
  );
}
