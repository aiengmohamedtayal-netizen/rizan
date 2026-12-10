import { useMemo } from "react";
import { Link } from "wouter";
import { Heart, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/context/StoreContext";

export function WishlistPage() {
  const { products, wishlist } = useStore();

  const savedProducts = useMemo(
    () => products.filter((p) => p.published && wishlist.includes(p.id)),
    [products, wishlist]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            المفضلة
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            العطور التي قمت بحفظها للرجوع إليها لاحقاً
          </p>
        </div>
        <span className="finance-numbers text-sm font-semibold px-3 py-1 rounded-full bg-secondary text-foreground">
          {savedProducts.length}
        </span>
      </div>

      {savedProducts.length === 0 ? (
        <div className="finance-card p-12 text-center flex flex-col items-center justify-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center text-muted-foreground">
            <Heart className="h-7 w-7" />
          </div>
          <div className="space-y-1 max-w-sm">
            <h2 className="text-base font-bold text-foreground">
              قائمة المفضلة فارغة حالياً
            </h2>
            <p className="text-xs text-muted-foreground">
              اضغط على أيقونة القلب على أي عطر لحفظه هنا والرجوع إليه في أي وقت.
            </p>
          </div>
          <Button asChild>
            <Link href="/shop">
              <span>استكشف العطور</span>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
