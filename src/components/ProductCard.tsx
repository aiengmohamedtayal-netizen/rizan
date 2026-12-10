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

        <div className="absolute top-3 right-3 flex flex-wrap gap-1.5">
          <Badge variant="secondary" className="backdrop-blur-md bg-card/85">
            {GENDER_LABELS[product.gender]}
          </Badge>
          {product.featured && (
            <Badge variant="default" className="shadow-xs">
              مميز
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={wishlisted ? "إزالة من المفضلة" : "إضافة للمفضلة"}
          className={cn(
            "absolute top-3 left-3 h-8 w-8 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors pressable cursor-pointer",
            wishlisted
              ? "bg-card/95 border-destructive/40 text-destructive"
              : "bg-card/85 border-border text-muted-foreground hover:text-destructive"
          )}
        >
          <Heart className={cn("h-4 w-4", wishlisted && "fill-current")} />
        </button>

        {totalStock === 0 && (
          <div className="absolute bottom-3 right-3">
            <Badge variant="destructive" className="backdrop-blur-md">
              نفد المخزون
            </Badge>
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1 gap-2">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="truncate">{category?.name || "عطر فاخر"}</span>
          <div className="flex items-center gap-2 shrink-0">
            {avgRating !== null && (
              <span className="inline-flex items-center gap-0.5 text-[#ECA43B] font-semibold finance-numbers text-[11px]">
                <Star className="h-3 w-3 fill-current" />
                {avgRating.toFixed(1)}
              </span>
            )}
            <span className="finance-numbers text-[11px]">
              {product.concentration}
            </span>
          </div>
        </div>

        <div>
          <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
            {product.name}
          </h3>
          {product.subtitle && (
            <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
              {product.subtitle}
            </p>
          )}
        </div>

        <div className="mt-auto pt-3 border-t border-border-subtle flex items-center justify-between gap-2">
          <div className="flex flex-col">
            <span className="text-[11px] text-muted-foreground">
              {product.variants.length > 1 ? "يبدأ من" : "السعر"}
            </span>
            <div className="flex items-center gap-2">
              <MoneyDisplay
                amount={minPrice}
                currency={config.currency}
                className="text-base font-bold text-foreground"
              />
              {firstCompare && firstCompare > minPrice && (
                <MoneyDisplay
                  amount={firstCompare}
                  currency={config.currency}
                  strikethrough
                  className="text-xs"
                />
              )}
            </div>
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
            التفاصيل
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
