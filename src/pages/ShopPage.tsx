import { useMemo, useState } from "react";
import { useSearch } from "wouter";
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  PackageOpen,
  ArrowUpDown,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProductCard } from "@/components/ProductCard";
import { StepProgressCard } from "@/components/StepProgressCard";
import { ProductGridSkeleton } from "@/components/LoadingSkeletons";
import { useStore } from "@/context/StoreContext";
import {
  CONCENTRATION_OPTIONS,
  GENDER_LABELS,
  type PerfumeConcentration,
  type PerfumeGender,
} from "@/types/store";
import { cn } from "@/lib/utils";

type SortOption =
  | "featured"
  | "price_asc"
  | "price_desc"
  | "most_ordered"
  | "top_rated"
  | "newest";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "featured", label: "الافتراضي (المميز)" },
  { value: "price_asc", label: "السعر: من الأقل إلى الأعلى" },
  { value: "price_desc", label: "السعر: من الأعلى إلى الأقل" },
  { value: "most_ordered", label: "الأكثر طلباً ومبيعاً" },
  { value: "top_rated", label: "الأعلى تقييماً" },
  { value: "newest", label: "الأحدث إضافة" },
];

const PRICE_PRESETS: {
  id: string;
  label: string;
  min: string;
  max: string;
}[] = [
  { id: "all", label: "كل الأسعار", min: "", max: "" },
  { id: "under500", label: "حتى 500", min: "", max: "500" },
  { id: "500to1500", label: "500 — 1500", min: "500", max: "1500" },
  { id: "over1500", label: "أكثر من 1500", min: "1500", max: "" },
];

export function ShopPage() {
  const { isLoading, products, categories, orders, reviews, cartCount, config } = useStore();
  const searchString = useSearch();
  const initialCategory = useMemo(() => {
    const params = new URLSearchParams(searchString);
    return params.get("category") || "all";
  }, [searchString]);

  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState<string>(initialCategory);
  const [concentration, setConcentration] = useState<string>("all");
  const [gender, setGender] = useState<string>("all");
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortOption>("featured");

  const visibleCategories = useMemo(
    () =>
      [...categories].filter((c) => c.visible).sort((a, b) => a.order - b.order),
    [categories]
  );

  const publishedProducts = useMemo(
    () => products.filter((p) => p.published),
    [products]
  );

  // Order count per product (non-cancelled)
  const orderCountByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const ord of orders) {
      if (ord.status === "cancelled") continue;
      for (const item of ord.items) {
        map.set(item.productId, (map.get(item.productId) || 0) + item.quantity);
      }
    }
    return map;
  }, [orders]);

  // Average rating per product (approved reviews)
  const ratingByProduct = useMemo(() => {
    const sums = new Map<string, { sum: number; count: number }>();
    for (const rev of reviews) {
      if (!rev.approved) continue;
      const cur = sums.get(rev.productId) || { sum: 0, count: 0 };
      sums.set(rev.productId, { sum: cur.sum + rev.rating, count: cur.count + 1 });
    }
    const avg = new Map<string, { avg: number; count: number }>();
    sums.forEach((v, k) => avg.set(k, { avg: v.sum / v.count, count: v.count }));
    return avg;
  }, [reviews]);

  const getLowestPrice = (p: (typeof products)[number]) =>
    p.variants.length > 0 ? Math.min(...p.variants.map((v) => v.price)) : 0;

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = minPrice.trim() ? Number(minPrice) : null;
    const max = maxPrice.trim() ? Number(maxPrice) : null;

    const list = publishedProducts.filter((product) => {
      if (categoryId !== "all" && product.categoryId !== categoryId) {
        return false;
      }
      if (
        concentration !== "all" &&
        product.concentration !== (concentration as PerfumeConcentration)
      ) {
        return false;
      }
      if (gender !== "all" && product.gender !== (gender as PerfumeGender)) {
        return false;
      }
      if (q) {
        const haystack = [
          product.name,
          product.subtitle,
          product.description,
          ...product.notes.top,
          ...product.notes.heart,
          ...product.notes.base,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (min !== null || max !== null) {
        const lowest = getLowestPrice(product);
        if (min !== null && Number.isFinite(min) && lowest < min) return false;
        if (max !== null && Number.isFinite(max) && lowest > max) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price_asc") {
        return getLowestPrice(a) - getLowestPrice(b);
      }
      if (sortBy === "price_desc") {
        return getLowestPrice(b) - getLowestPrice(a);
      }
      if (sortBy === "most_ordered") {
        const diff =
          (orderCountByProduct.get(b.id) || 0) -
          (orderCountByProduct.get(a.id) || 0);
        if (diff !== 0) return diff;
        return Number(b.featured) - Number(a.featured);
      }
      if (sortBy === "top_rated") {
        const rA = ratingByProduct.get(a.id);
        const rB = ratingByProduct.get(b.id);
        const avgDiff = (rB?.avg || 0) - (rA?.avg || 0);
        if (avgDiff !== 0) return avgDiff;
        return (rB?.count || 0) - (rA?.count || 0);
      }
      if (sortBy === "newest") {
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      // featured
      if (a.featured !== b.featured) return Number(b.featured) - Number(a.featured);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    publishedProducts,
    query,
    categoryId,
    concentration,
    gender,
    minPrice,
    maxPrice,
    sortBy,
    orderCountByProduct,
    ratingByProduct,
  ]);

  const hasFilters =
    query !== "" ||
    categoryId !== "all" ||
    concentration !== "all" ||
    gender !== "all" ||
    minPrice !== "" ||
    maxPrice !== "" ||
    sortBy !== "featured";

  const resetFilters = () => {
    setQuery("");
    setCategoryId("all");
    setConcentration("all");
    setGender("all");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("featured");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            المتجر العطري
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            ابحث وفلتر ورتّب العطور حسب السعر والأكثر طلباً والأعلى تقييماً
          </p>
        </div>
        <div className="text-xs text-muted-foreground">
          عدد النتائج:{" "}
          <span className="finance-numbers font-semibold text-foreground">
            {filteredProducts.length}
          </span>
        </div>
      </div>

      {/* Filters + Step Progress Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Filters & Sorting Panel */}
        <div className="lg:col-span-8 finance-card p-4 sm:p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                <span>البحث والفلترة والترتيب</span>
              </div>
              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>إعادة ضبط</span>
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="relative sm:col-span-2">
                <Search className="h-4 w-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث باسم العطر أو النوتات العطرية..."
                  className="pr-9 h-11"
                />
              </div>

              <Select
                value={sortBy}
                onValueChange={(v) => setSortBy(v as SortOption)}
              >
                <SelectTrigger>
                  <div className="flex items-center gap-1.5 truncate">
                    <ArrowUpDown className="h-3.5 w-3.5 text-primary shrink-0" />
                    <SelectValue placeholder="ترتيب حسب" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="كل الأقسام" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الأقسام</SelectItem>
                  {visibleCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={concentration} onValueChange={setConcentration}>
                <SelectTrigger>
                  <SelectValue placeholder="كل التركيزات" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل التركيزات</SelectItem>
                  {CONCENTRATION_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={gender} onValueChange={setGender}>
                <SelectTrigger>
                  <SelectValue placeholder="الفئة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل (رجالي / نسائي / للجنسين)</SelectItem>
                  {(Object.keys(GENDER_LABELS) as PerfumeGender[]).map((key) => (
                    <SelectItem key={key} value={key}>
                      {GENDER_LABELS[key]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Price Range + Quick Price Chips */}
          <div className="pt-3 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {PRICE_PRESETS.map((preset) => {
                const isSelected =
                  minPrice === preset.min && maxPrice === preset.max;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setMinPrice(preset.min);
                      setMaxPrice(preset.max);
                    }}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors pressable cursor-pointer",
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-surface-subtle text-muted-foreground border-border hover:text-foreground hover:bg-secondary/70"
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:w-52 shrink-0">
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder={`من (${config.currency})`}
                className="finance-numbers text-xs h-10"
              />
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder={`إلى (${config.currency})`}
                className="finance-numbers text-xs h-10"
              />
            </div>
          </div>
        </div>

        {/* Real-time Order Journey Tracker beside the filter */}
        <StepProgressCard
          currentStep={cartCount > 0 ? 1 : 0}
          ctaHref={cartCount > 0 ? "/checkout" : undefined}
          ctaLabel={cartCount > 0 ? "إتمام الطلب الآن" : undefined}
          className="lg:col-span-4"
        />
      </div>

      {/* Results / Empty States */}
      {isLoading && publishedProducts.length === 0 ? (
        <ProductGridSkeleton count={8} />
      ) : publishedProducts.length === 0 ? (
        <div className="finance-card p-12 text-center flex flex-col items-center justify-center gap-4">
          <div className="h-16 w-16 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center text-primary">
            <PackageOpen className="h-8 w-8" />
          </div>
          <div className="space-y-1.5 max-w-md">
            <h2 className="text-lg font-bold text-foreground">
              لا توجد عطور متاحة حالياً
            </h2>
            <p className="text-sm text-muted-foreground">
              ترقبوا إطلاق مجموعتنا العطرية الجديدة قريباً.
            </p>
          </div>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="finance-card p-12 text-center flex flex-col items-center justify-center gap-4">
          <p className="text-base font-semibold text-foreground">
            لا توجد عطور تطابق خيارات البحث الحالية
          </p>
          <Button variant="outline" onClick={resetFilters}>
            <RotateCcw className="h-4 w-4" />
            <span>إعادة ضبط الفلاتر</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
