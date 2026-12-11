import React from "react";
import { Link } from "wouter";
import { Sparkles, ArrowLeft, Heart, Star } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { MoneyDisplay } from "@/components/MoneyDisplay";
import { GENDER_LABELS, type PerfumeProduct } from "@/types/store";
import { useStore } from "@/context/StoreContext";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: PerfumeProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const { config, categories, reviews, isWishlisted, toggleWishlist } =
    useStore();
  const category = categories.find((c) => c.id === product.categoryId);
  const prices = product.variants.map((v) => v.price);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const firstCompare = product.variants.find(
    (v) => v.compareAtPrice && v.compareAtPrice > v.price
  )?.compareAtPrice;

  const approvedReviews = reviews.filter(
    (r) => r.productId === product.id && r.approved
  );
  const avgRating =
    approvedReviews.length > 0
      ? approvedReviews.reduce((s, r) => s + r.rating, 0) /
        approvedReviews.length
      : null;

  const wishlisted = isWishlisted(product.id);

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleWishlist(product.id);
    toast.success(
      added
        ? `تمت إضافة "${product.name}" إلى المفضلة`
        : `تمت إزالة "${product.name}" من المفضلة`
    );
  };

  return (
    <Link
      href={`/product/${product.id}`}
      className="group finance-card overflow-hidden flex flex-col pressable focus-ring transition-all hover:border-ring/50"
    >
      <div className="relative aspect-[4/4] w-full bg-surface-subtle overflow-hidden border-b border-border-subtle">
        {product.mainImage ? (
          <img
            src={product.mainImage}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-muted-foreground p-6">
            <div className="h-14 w-14 rounded-2xl bg-secondary/70 border border-border flex items-center justify-center">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
            <span className="text-xs text-muted-foreground">
              {product.concentration}
            </span>
          </div>
        )}

        <div className="absolute top-2 right-2 sm:top-3 sm:right-3 flex flex-wrap gap-1 sm:gap-1.5 max-w-[calc(100%-3rem)]">
          <Badge variant="secondary" className="backdrop-blur-md bg-card/85 text-[10px] sm:text-xs px-1.5 sm:px-2.5 py-0.5">
            {GENDER_LABELS[product.gender]}
          </Badge>
          {product.featured && (
            <Badge variant="default" className="shadow-xs text-[10px] sm:text-xs px-1.5 sm:px-2.5 py-0.5">
              مميز
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={wishlisted ? "إزالة من المفضلة" : "إضافة للمفضلة"}
          className={cn(
            "absolute top-2 left-2 sm:top-3 sm:left-3 h-8 w-8 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors pressable cursor-pointer",
            wishlisted
              ? "bg-card/95 border-destructive/40 text-destructive"
              : "bg-card/85 border-border text-muted-foreground hover:text-destructive"
          )}
        >
          <Heart className={cn("h-4 w-4", wishlisted && "fill-current")} />
        </button>

        {totalStock === 0 && (
          <div className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3">
            <Badge variant="destructive" className="backdrop-blur-md text-[10px] sm:text-xs">
              نفد المخزون
            </Badge>
          </div>
        )}
      </div>

      <div className="p-3 sm:p-4 flex flex-col flex-1 gap-1.5 sm:gap-2 min-w-0">
        <div className="flex items-center justify-between gap-1.5 text-[11px] sm:text-xs text-muted-foreground min-w-0">
          <span className="truncate">{category?.name || "عطر فاخر"}</span>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {avgRating !== null && (
              <span className="inline-flex items-center gap-0.5 text-[#ECA43B] font-semibold finance-numbers text-[11px]">
                <Star className="h-3 w-3 fill-current" />
                {avgRating.toFixed(1)}
              </span>
            )}
            <span className="finance-numbers text-[10px] sm:text-[11px] hidden min-[400px]:inline">
              {product.concentration}
            </span>
          </div>
        </div>

        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
            {product.name}
          </h3>
          {product.subtitle && (
            <p className="text-[11px] sm:text-xs text-muted-foreground line-clamp-1 mt-0.5">
              {product.subtitle}
            </p>
          )}
        </div>

        <div className="mt-auto pt-2.5 sm:pt-3 border-t border-border-subtle flex items-center justify-between gap-1.5">
          <div className="flex flex-col min-w-0">
            <span className="text-[10px] sm:text-[11px] text-muted-foreground">
              {product.variants.length > 1 ? "يبدأ من" : "السعر"}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <MoneyDisplay
                amount={minPrice}
                currency={config.currency}
                className="text-sm sm:text-base font-bold text-foreground"
              />
              {firstCompare && firstCompare > minPrice && (
                <MoneyDisplay
                  amount={firstCompare}
                  currency={config.currency}
                  strikethrough
                  className="text-[11px] sm:text-xs"
                />
              )}
            </div>
          </div>

          <span className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-primary shrink-0">
            التفاصيل
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
