import React, { useEffect, useMemo, useState } from "react";
import { Link, useRoute } from "wouter";
import {
  ArrowRight,
  ShoppingBag,
  Sparkles,
  Droplets,
  Flame,
  Wind,
  CheckCircle2,
  AlertCircle,
  Minus,
  Plus,
  Heart,
  MessageCircle,
  Star,
  Clock,
  Sun,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MoneyDisplay } from "@/components/MoneyDisplay";
import { StepProgressCard } from "@/components/StepProgressCard";
import { useStore } from "@/context/StoreContext";
import {
  GENDER_LABELS,
  SCENT_FAMILY_LABELS,
  SEASON_LABELS,
  TIME_OF_DAY_LABELS,
} from "@/types/store";
import { buildProductWhatsAppMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { formatDateArabic } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ProductDetailsPage() {
  const [, params] = useRoute("/product/:id");
  const {
    products,
    categories,
    reviews,
    cartCount,
    config,
    addToCart,
    setCartOpen,
    isWishlisted,
    toggleWishlist,
    createReview,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.id === params?.id),
    [products, params?.id]
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);

  // Review form state
  const [reviewerName, setReviewerName] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id || "");
      setSelectedImage(product.mainImage || product.gallery[0] || "");
      setQuantity(1);
    }
  }, [product?.id]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="finance-card p-10 text-center space-y-4">
          <h1 className="text-xl font-bold text-foreground">العطر غير موجود</h1>
          <p className="text-sm text-muted-foreground">
            قد يكون هذا المنتج قد تم حذفه أو لم يعد متاحاً في المتجر.
          </p>
          <Button asChild variant="outline">
            <Link href="/shop">
              <ArrowRight className="h-4 w-4" />
              <span>العودة إلى المتجر</span>
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const category = categories.find((c) => c.id === product.categoryId);
  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ||
    product.variants[0];

  const allImages = [
    product.mainImage,
    ...product.gallery.filter((img) => img && img !== product.mainImage),
  ].filter(Boolean);

  const hasPyramid =
    product.notes.top.length > 0 ||
    product.notes.heart.length > 0 ||
    product.notes.base.length > 0;

  const approvedReviews = reviews.filter(
    (r) => r.productId === product.id && r.approved
  );
  const avgRating =
    approvedReviews.length > 0
      ? approvedReviews.reduce((s, r) => s + r.rating, 0) /
        approvedReviews.length
      : 0;

  const wishlisted = isWishlisted(product.id);

  const handleAddToCart = () => {
    if (!activeVariant) {
      toast.error("لا يوجد حجم متاح لهذا العطر");
      return;
    }
    if (activeVariant.stock <= 0) {
      toast.error("هذا الحجم غير متوفر في المخزون حالياً");
      return;
    }
    addToCart({
      productId: product.id,
      variantId: activeVariant.id,
      productName: product.name,
      sizeLabel: activeVariant.sizeLabel,
      unitPrice: activeVariant.price,
      quantity,
      image: product.mainImage || allImages[0] || "",
    });
    toast.success(`تمت إضافة "${product.name}" (${activeVariant.sizeLabel}) إلى السلة`);
    setCartOpen(true);
  };

  const handleWhatsAppOrder = () => {
    if (!activeVariant) return;
    if (!config.whatsappNumber) {
      toast.info("رقم واتساب المتجر غير مضاف حالياً — يمكنك الطلب مباشرة عبر السلة");
      return;
    }
    const msg = buildProductWhatsAppMessage(
      product,
      activeVariant,
      quantity,
      config.currency,
      config.storeName
    );
    const url = buildWhatsAppUrl(config.whatsappNumber, msg);
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim() || !reviewComment.trim()) {
      toast.error("يرجى كتابة اسمك ورأيك في العطر");
      return;
    }
    setSubmittingReview(true);
    try {
      await createReview({
        productId: product.id,
        customerName: reviewerName.trim(),
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviewerName("");
      setReviewRating(5);
      setReviewComment("");
      toast.success("شكراً لتقييمك! سيظهر التقييم بعد مراجعته من الإدارة.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const perf = product.performance;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 lg:pb-8 space-y-8 sm:space-y-12">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Link href="/shop" className="hover:text-foreground inline-flex items-center gap-1">
          <ArrowRight className="h-3.5 w-3.5" />
          <span>المتجر</span>
        </Link>
        <span>/</span>
        {category && (
          <>
            <span>{category.name}</span>
            <span>/</span>
          </>
        )}
        <span className="text-foreground font-medium">{product.name}</span>
      </div>

      {/* Live Order Journey Progress */}
      <StepProgressCard currentStep={cartCount > 0 ? 1 : 0} compact />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="finance-card overflow-hidden aspect-square bg-surface-subtle flex items-center justify-center">
            {selectedImage ? (
              <img
                src={selectedImage}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-3 text-muted-foreground p-8">
                <Sparkles className="h-10 w-10 text-primary" />
                <span className="text-sm">{product.name}</span>
              </div>
            )}
          </div>

          {allImages.length > 1 && (
            <div className="grid grid-cols-5 gap-2.5">
              {allImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={cn(
                    "aspect-square rounded-xl overflow-hidden border pressable cursor-pointer bg-surface-subtle",
                    selectedImage === img
                      ? "border-primary ring-2 ring-ring/50"
                      : "border-border-subtle opacity-75 hover:opacity-100"
                  )}
                >
                  <img
                    src={img}
                    alt={`${product.name} ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Variants */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {category && <Badge variant="outline">{category.name}</Badge>}
              <Badge variant="secondary">{GENDER_LABELS[product.gender]}</Badge>
              <Badge variant="info" className="finance-numbers">
                {product.concentration}
              </Badge>
              {approvedReviews.length > 0 && (
                <Badge variant="outline" className="gap-1 text-[#ECA43B]">
                  <Star className="h-3 w-3 fill-current" />
                  <span className="finance-numbers">{avgRating.toFixed(1)}</span>
                  <span className="text-muted-foreground">
                    ({approvedReviews.length})
                  </span>
                </Badge>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-foreground leading-tight">{product.name}</h1>
            {product.subtitle && (
              <p className="text-base text-muted-foreground">{product.subtitle}</p>
            )}
          </div>

          {/* Dynamic Price */}
          {activeVariant && (
            <div className="finance-card-soft p-4 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">السعر للحجم المختار</span>
                <div className="flex items-center gap-3">
                  <MoneyDisplay
                    amount={activeVariant.price}
                    currency={config.currency}
                    className="text-2xl font-bold text-foreground"
                  />
                  {activeVariant.compareAtPrice &&
                    activeVariant.compareAtPrice > activeVariant.price && (
                      <MoneyDisplay
                        amount={activeVariant.compareAtPrice}
                        currency={config.currency}
                        strikethrough
                        className="text-sm"
                      />
                    )}
                </div>
              </div>

              <div className="text-left">
                {activeVariant.stock > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      متوفر (<span className="finance-numbers">{activeVariant.stock}</span>)
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-destructive">
                    <AlertCircle className="h-4 w-4" />
                    <span>نفد المخزون</span>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Size Selector */}
          <div className="space-y-2.5">
            <label className="text-sm font-semibold text-foreground block">
              اختر حجم الزجاجة
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {product.variants.map((variant) => {
                const isSelected = activeVariant?.id === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setQuantity(1);
                    }}
                    className={cn(
                      "rounded-xl p-3 min-h-[44px] border text-right pressable cursor-pointer transition-colors",
                      isSelected
                        ? "border-primary bg-accent/60 text-foreground"
                        : "border-border bg-surface-subtle hover:bg-secondary/60 text-foreground",
                      variant.stock === 0 && "opacity-55"
                    )}
                  >
                    <div className="finance-numbers text-sm font-bold">
                      {variant.sizeLabel}
                    </div>
                    <MoneyDisplay
                      amount={variant.price}
                      currency={config.currency}
                      className="text-xs text-muted-foreground mt-0.5"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity + Add to Cart + Wishlist + WhatsApp */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="inline-flex items-center justify-between sm:justify-center gap-3 rounded-xl border border-border bg-surface-subtle px-2 h-11">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="h-9 w-9 rounded-lg flex items-center justify-center hover:bg-secondary pressable cursor-pointer"
                  aria-label="تقليل الكمية"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="finance-numbers text-sm font-bold min-w-6 text-center">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      activeVariant
                        ? Math.min(Math.max(1, activeVariant.stock), q + 1)
                        : q + 1
                    )
                  }
                  className="h-9 w-9 rounded-lg flex items-center justify-center hover:bg-secondary pressable cursor-pointer"
                  aria-label="زيادة الكمية"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <Button
                size="lg"
                className="flex-1 min-h-[44px]"
                disabled={!activeVariant || activeVariant.stock <= 0}
                onClick={handleAddToCart}
              >
                <ShoppingBag className="h-4 w-4" />
                <span>أضف إلى السلة</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="lg"
                className={cn("px-4", wishlisted && "border-destructive/50 text-destructive")}
                onClick={() => {
                  const added = toggleWishlist(product.id);
                  toast.success(
                    added
                      ? `تمت إضافة "${product.name}" إلى المفضلة`
                      : `تمت إزالة "${product.name}" من المفضلة`
                  );
                }}
                aria-label="حفظ في المفضلة"
                title="حفظ في المفضلة"
              >
                <Heart className={cn("h-4 w-4", wishlisted && "fill-current")} />
              </Button>
            </div>

            {config.whatsappNumber && activeVariant && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                onClick={handleWhatsAppOrder}
              >
                <MessageCircle className="h-4 w-4 text-primary" />
                <span>اطلب الآن عبر واتساب</span>
              </Button>
            )}
          </div>

          {/* Description */}
          {product.description && (
            <div className="space-y-2 pt-2 border-t border-border-subtle">
              <h2 className="text-sm font-semibold text-foreground">وصف العطر</h2>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}

          {/* Performance Indicators */}
          {perf && (
            <div className="finance-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-foreground">
                  أداء العطر ومناسباته
                </h2>
                <Badge variant="secondary">
                  {SCENT_FAMILY_LABELS[perf.scentFamily]}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <Clock className="h-3.5 w-3.5 text-primary" />
                      <span>الثبات</span>
                    </span>
                    <span className="finance-numbers font-semibold text-foreground">
                      {perf.longevity} / 5
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <div
                        key={n}
                        className={cn(
                          "h-2 rounded-full",
                          n <= perf.longevity ? "bg-primary" : "bg-secondary"
                        )}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <Wind className="h-3.5 w-3.5 text-[#ECA43B]" />
                      <span>الفوحان</span>
                    </span>
                    <span className="finance-numbers font-semibold text-foreground">
                      {perf.sillage} / 5
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <div
                        key={n}
                        className={cn(
                          "h-2 rounded-full",
                          n <= perf.sillage ? "bg-[#ECA43B]" : "bg-secondary"
                        )}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-border-subtle">
                <Badge variant="outline" className="gap-1.5">
                  <Sun className="h-3 w-3 text-[#ECA43B]" />
                  <span>الموسم: {SEASON_LABELS[perf.season]}</span>
                </Badge>
                <Badge variant="outline" className="gap-1.5">
                  <Sparkles className="h-3 w-3 text-primary" />
                  <span>الوقت المناسب: {TIME_OF_DAY_LABELS[perf.timeOfDay]}</span>
                </Badge>
              </div>
            </div>
          )}

          {/* Fragrance Notes Pyramid */}
          {hasPyramid && (
            <div className="finance-card p-5 space-y-4">
              <h2 className="text-base font-bold text-foreground">الهرم العطري</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="finance-card-soft p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-info-foreground dark:text-info">
                    <Wind className="h-3.5 w-3.5" />
                    <span>افتتاحية العطر</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {product.notes.top.length > 0 ? (
                      product.notes.top.map((note, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {note}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </div>
                </div>

                <div className="finance-card-soft p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Droplets className="h-3.5 w-3.5" />
                    <span>قلب العطر</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {product.notes.heart.length > 0 ? (
                      product.notes.heart.map((note, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {note}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </div>
                </div>

                <div className="finance-card-soft p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-warning-foreground dark:text-[#ECA43B]">
                    <Flame className="h-3.5 w-3.5" />
                    <span>قاعدة العطر</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {product.notes.base.length > 0 ? (
                      product.notes.base.map((note, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {note}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="pt-8 border-t border-border-subtle space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-foreground">تقييمات العملاء</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              تجارب عملائنا مع {product.name}
            </p>
          </div>
          {approvedReviews.length > 0 && (
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <Star className="h-4 w-4 text-[#ECA43B] fill-current" />
              <span className="finance-numbers">{avgRating.toFixed(1)}</span>
              <span className="text-xs font-normal text-muted-foreground">
                من {approvedReviews.length} تقييم
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Reviews List */}
          <div className="lg:col-span-7 space-y-3">
            {approvedReviews.length === 0 ? (
              <div className="finance-card-soft p-8 text-center text-sm text-muted-foreground">
                لا توجد تقييمات منشورة لهذا العطر بعد — كن أول من يشارك تجربته!
              </div>
            ) : (
              approvedReviews.map((rev) => (
                <div key={rev.id} className="finance-card p-4 space-y-2">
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
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {rev.comment}
                  </p>
                  <p className="text-[11px] text-muted-foreground/80">
                    {formatDateArabic(rev.createdAt)}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Add Review Form */}
          <form
            onSubmit={handleSubmitReview}
            className="lg:col-span-5 finance-card p-5 space-y-4"
          >
            <h3 className="text-base font-bold text-foreground">أضف تقييمك</h3>

            <div className="space-y-1.5">
              <Label className="text-xs">تقييمك بالنجوم</Label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1 cursor-pointer pressable"
                    aria-label={`${star} نجوم`}
                  >
                    <Star
                      className={cn(
                        "h-6 w-6 transition-colors",
                        star <= reviewRating
                          ? "text-[#ECA43B] fill-current"
                          : "text-muted-foreground/40"
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reviewerName" className="text-xs">
                الاسم *
              </Label>
              <Input
                id="reviewerName"
                required
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="اسمك الكريم"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reviewComment" className="text-xs">
                رأيك في العطر *
              </Label>
              <Textarea
                id="reviewComment"
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="شاركنا تجربتك مع الثبات والفوحان والرائحة..."
                className="min-h-[84px]"
              />
            </div>

            <Button
              type="submit"
              className="w-full min-h-[44px]"
              disabled={submittingReview}
            >
              {submittingReview ? "جاري الإرسال..." : "إرسال التقييم"}
            </Button>
          </form>
        </div>
      </section>

      {/* Thumb-friendly Sticky Mobile Add-to-Cart Bar */}
      {activeVariant && (
        <div className="lg:hidden fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] inset-x-0 z-30 bg-background/95 backdrop-blur-md border-t border-border px-4 py-2.5 shadow-lg">
          <div className="max-w-md mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] text-muted-foreground finance-numbers truncate">
                {activeVariant.sizeLabel}
              </div>
              <MoneyDisplay
                amount={activeVariant.price}
                currency={config.currency}
                className="text-base font-bold text-foreground"
              />
            </div>
            <Button
              size="lg"
              className="flex-1 max-w-[220px] min-h-[44px]"
              disabled={activeVariant.stock <= 0}
              onClick={handleAddToCart}
            >
              <ShoppingBag className="h-4 w-4" />
              <span>
                {activeVariant.stock > 0 ? "أضف إلى السلة" : "نفد المخزون"}
              </span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
