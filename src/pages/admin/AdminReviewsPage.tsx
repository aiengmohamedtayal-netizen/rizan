import { useMemo, useState } from "react";
import { Star, Check, EyeOff, Trash2, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStore } from "@/context/StoreContext";
import { STORE_REVIEW_PRODUCT_ID } from "@/components/StoreRatingSection";
import { formatDateArabic } from "@/lib/format";
import { cn } from "@/lib/utils";

export function AdminReviewsPage() {
  const { reviews, products, approveReview, deleteReview } = useStore();
  const [filter, setFilter] = useState<"all" | "pending" | "approved">("all");

  const filtered = useMemo(() => {
    if (filter === "pending") return reviews.filter((r) => !r.approved);
    if (filter === "approved") return reviews.filter((r) => r.approved);
    return reviews;
  }, [reviews, filter]);

  const handleToggleApprove = async (id: string, next: boolean) => {
    await approveReview(id, next);
    toast.success(next ? "تم اعتماد ونشر التقييم" : "تم إخفاء التقييم");
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا التقييم؟")) return;
    await deleteReview(id);
    toast.success("تم حذف التقييم");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            تقييمات العملاء
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            راجع تقييمات المنتجات ووافق على نشرها في المتجر
          </p>
        </div>

        <Tabs
          value={filter}
          onValueChange={(v) =>
            setFilter(v as "all" | "pending" | "approved")
          }
          dir="rtl"
        >
          <TabsList>
            <TabsTrigger value="all">
              الكل (<span className="finance-numbers">{reviews.length}</span>)
            </TabsTrigger>
            <TabsTrigger value="pending">
              قيد المراجعة (
              <span className="finance-numbers">
                {reviews.filter((r) => !r.approved).length}
              </span>
              )
            </TabsTrigger>
            <TabsTrigger value="approved">
              معتمدة (
              <span className="finance-numbers">
                {reviews.filter((r) => r.approved).length}
              </span>
              )
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {filtered.length === 0 ? (
        <div className="finance-card p-12 text-center flex flex-col items-center justify-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center text-primary">
            <MessageSquare className="h-7 w-7" />
          </div>
          <div className="space-y-1 max-w-sm">
            <h2 className="text-base font-bold text-foreground">
              لا توجد تقييمات في هذا القسم حالياً
            </h2>
            <p className="text-xs text-muted-foreground">
              عندما يضيف العملاء تقييماتهم في صفحات العطور ستظهر هنا للمراجعة والموافقة.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((rev) => {
            const prod = products.find((p) => p.id === rev.productId);
            return (
              <div key={rev.id} className="finance-card p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-foreground">
                        {rev.customerName}
                      </span>
                      <Badge variant={rev.approved ? "success" : "warning"}>
                        {rev.approved ? "منشور" : "بانتظار الموافقة"}
                      </Badge>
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
                    <p className="text-xs text-muted-foreground">
                      المنتج:{" "}
                      {rev.productId === STORE_REVIEW_PRODUCT_ID
                        ? "تقييم متجر ريزان العام"
                        : prod?.name || "منتج محذوف"}{" "}
                      • {formatDateArabic(rev.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant={rev.approved ? "outline" : "default"}
                      size="sm"
                      onClick={() => handleToggleApprove(rev.id, !rev.approved)}
                    >
                      {rev.approved ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>إخفاء</span>
                        </>
                      ) : (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>اعتماد ونشر</span>
                        </>
                      )}
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(rev.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>حذف</span>
                    </Button>
                  </div>
                </div>

                <p className="text-sm text-foreground bg-surface-subtle rounded-lg p-3 border border-border-subtle">
                  {rev.comment}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
