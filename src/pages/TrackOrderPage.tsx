import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { useSearch } from "wouter";
import {
  Search,
  PackageCheck,
  Clock,
  Box,
  Truck,
  CheckCircle2,
  XCircle,
  FileDown,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MoneyDisplay } from "@/components/MoneyDisplay";
import { useStore } from "@/context/StoreContext";
import { verifyOrderPhone } from "@/lib/egypt";
import { formatDateArabic } from "@/lib/format";
import {
  ORDER_STATUS_LABELS,
  type Order,
  type OrderStatus,
} from "@/types/store";
import { cn } from "@/lib/utils";

const InvoicePreviewDialog = lazy(() =>
  import("@/components/InvoicePreviewDialog").then((m) => ({
    default: m.InvoicePreviewDialog,
  }))
);

const STEPS: {
  key: Exclude<OrderStatus, "cancelled">;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: "new",
    label: "تم استلام الطلب",
    desc: "تم تسجيل طلبك بنجاح وبانتظار المراجعة",
    icon: Clock,
  },
  {
    key: "preparing",
    label: "قيد التجهيز",
    desc: "جاري تجهيز وتغليف عطرك بعناية",
    icon: Box,
  },
  {
    key: "shipped",
    label: "تم الشحن",
    desc: "الطلب في طريقه إليك مع شركة التوصيل",
    icon: Truck,
  },
  {
    key: "completed",
    label: "مكتمل",
    desc: "تم تسليم الطلب بنجاح",
    icon: CheckCircle2,
  },
];

const STATUS_BADGE_VARIANT: Record<
  OrderStatus,
  "info" | "warning" | "default" | "success" | "destructive"
> = {
  new: "info",
  preparing: "warning",
  shipped: "default",
  completed: "success",
  cancelled: "destructive",
};

function findOrderByQuery(
  orders: Order[],
  raw: string,
  phoneRaw: string
): Order | null {
  const q = raw.trim().toLowerCase();
  if (!q || !phoneRaw.trim()) return null;
  const numericOnly = q.replace(/^ord-?/i, "");
  const found =
    orders.find((o) => {
      const num = o.orderNumber.toLowerCase();
      const id = o.id.toLowerCase();
      return (
        num === q ||
        id === q ||
        num === `ord-${numericOnly}` ||
        num.replace("ord-", "") === numericOnly
      );
    }) ?? null;
  if (!found) return null;
  return verifyOrderPhone(phoneRaw, found.customer.phone) ? found : null;
}

export function TrackOrderPage() {
  const { orders, config, trackOrder } = useStore();
  const searchString = useSearch();
  const initialQuery = useMemo(() => {
    const params = new URLSearchParams(searchString);
    return params.get("id") || "";
  }, [searchString]);

  const [inputValue, setInputValue] = useState(initialQuery);
  const [phoneInput, setPhoneInput] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [submittedPhone, setSubmittedPhone] = useState("");
  const [formError, setFormError] = useState("");
  const [remoteOrder, setRemoteOrder] = useState<Order | null>(null);
  const [searching, setSearching] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  useEffect(() => {
    if (initialQuery) {
      setInputValue(initialQuery);
    }
  }, [initialQuery]);

  useEffect(() => {
    let active = true;
    const q = submittedQuery.trim();
    const p = submittedPhone.trim();
    if (!q || !p) {
      setRemoteOrder(null);
      return;
    }
    setSearching(true);
    trackOrder(q, p)
      .then((found) => {
        if (active) setRemoteOrder(found);
      })
      .catch(() => {
        if (active) setRemoteOrder(null);
      })
      .finally(() => {
        if (active) setSearching(false);
      });
    return () => {
      active = false;
    };
  }, [submittedQuery, submittedPhone, trackOrder]);

  const localMatched = useMemo(
    () => findOrderByQuery(orders, submittedQuery, submittedPhone),
    [orders, submittedQuery, submittedPhone]
  );

  const matchedOrder = remoteOrder ?? localMatched;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = inputValue.trim();
    const p = phoneInput.trim();
    if (!q) {
      setFormError("يرجى إدخال رقم الطلب أولاً (مثال: ORD-1001).");
      return;
    }
    if (p.replace(/[^\d٠-٩]/g, "").length < 10) {
      setFormError(
        "لحماية خصوصية بياناتك، يرجى إدخال رقم الموبايل الكامل المسجّل في الطلب."
      );
      return;
    }
    setFormError("");
    setSubmittedQuery(q);
    setSubmittedPhone(p);
  };

  const currentStepIndex = matchedOrder
    ? STEPS.findIndex((s) => s.key === matchedOrder.status)
    : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-secondary/80 text-primary text-xs font-medium border border-border">
          <PackageCheck className="h-3.5 w-3.5 text-[#ECA43B]" />
          <span>متابعة فورية لطلبك</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
          تتبع حالة طلبك
        </h1>
        <p className="text-sm text-muted-foreground max-w-lg mx-auto">
          أدخل رقم الطلب (مثال: <span className="finance-numbers">ORD-1001</span>) مع رقم الموبايل الكامل المسجّل عند الطلب للتحقق الآمن وعرض الفاتورة.
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="finance-card p-4 sm:p-5 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="relative sm:col-span-5">
            <Search className="h-4 w-4 text-muted-foreground absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={inputValue}
              autoComplete="off"
              onChange={(e) => {
                setInputValue(e.target.value);
                if (formError) setFormError("");
              }}
              placeholder="رقم الطلب (مثال: ORD-1001)"
              className="pr-10 h-11 finance-numbers text-right"
            />
          </div>
          <div className="relative sm:col-span-4">
            <Phone className="h-4 w-4 text-muted-foreground absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phoneInput}
              onChange={(e) => {
                setPhoneInput(e.target.value);
                if (formError) setFormError("");
              }}
              placeholder="رقم الموبايل الكامل (01xxxxxxxxx)"
              className="pr-10 h-11 finance-numbers text-right"
            />
          </div>
          <Button
            type="submit"
            size="lg"
            disabled={searching}
            className="sm:col-span-3"
          >
            <span>{searching ? "جاري البحث..." : "تتبع الطلب"}</span>
          </Button>
        </div>

        {formError ? (
          <p className="text-xs text-destructive">{formError}</p>
        ) : (
          <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>
              التحقق برقم الهاتف يحمي بيانات المستلم والعنوان والفاتورة من العرض غير المصرح به.
            </span>
          </p>
        )}
      </form>

      {/* Result */}
      {submittedQuery && submittedPhone && !searching && !matchedOrder && (
        <div className="finance-card p-8 text-center space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-destructive/15 text-destructive border border-destructive/30 flex items-center justify-center mx-auto">
            <XCircle className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-foreground">
            لم يتم العثور على طلب مطابق
          </h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            تأكد من صحة رقم الطلب (مثل{" "}
            <span className="finance-numbers font-semibold text-foreground">
              ORD-1001
            </span>
            ) وتطابق رقم الموبايل الكامل المسجّل في الطلب ثم حاول مرة أخرى.
          </p>
        </div>
      )}

      {matchedOrder && (
        <div className="finance-card p-6 sm:p-8 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border-subtle">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="finance-numbers text-xl font-bold text-foreground">
                  {matchedOrder.orderNumber}
                </span>
                <Badge variant={STATUS_BADGE_VARIANT[matchedOrder.status]}>
                  {ORDER_STATUS_LABELS[matchedOrder.status]}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                تاريخ الطلب: {formatDateArabic(matchedOrder.createdAt)} • آخر تحديث:{" "}
                {formatDateArabic(matchedOrder.updatedAt)}
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setInvoiceOpen(true)}
            >
              <FileDown className="h-4 w-4" />
              <span>عرض / تحميل الفاتورة PDF</span>
            </Button>
          </div>

          {/* Progress Stepper */}
          {matchedOrder.status === "cancelled" ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex items-center gap-3 text-destructive-foreground">
              <XCircle className="h-5 w-5 text-destructive shrink-0" />
              <div className="text-sm">
                <p className="font-bold text-foreground">تم إلغاء هذا الطلب</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  إذا كان لديك أي استفسار يرجى التواصل معنا عبر قنوات التواصل في أسفل الصفحة.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                const isDone = idx <= currentStepIndex;
                const isCurrent = idx === currentStepIndex;
                return (
                  <div
                    key={step.key}
                    className={cn(
                      "rounded-xl p-4 border transition-colors space-y-2",
                      isCurrent
                        ? "border-primary bg-secondary/70"
                        : isDone
                        ? "border-primary/40 bg-surface-subtle"
                        : "border-border-subtle bg-surface-subtle/50 opacity-55"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={cn(
                          "h-9 w-9 rounded-lg flex items-center justify-center",
                          isDone
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-muted-foreground"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="finance-numbers text-xs text-muted-foreground">
                        0{idx + 1}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {step.label}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Customer & Items Summary */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2">
            <div className="md:col-span-5 finance-card-soft p-4 space-y-2 text-xs">
              <h3 className="text-sm font-bold text-foreground">بيانات المستلم</h3>
              <p className="text-foreground font-medium">
                {matchedOrder.customer.fullName}
              </p>
              <p className="flex items-start gap-1.5 text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                <span>
                  {matchedOrder.customer.governorate} —{" "}
                  {matchedOrder.customer.address}
                </span>
              </p>
            </div>

            <div className="md:col-span-7 finance-card-soft p-4 space-y-3">
              <h3 className="text-sm font-bold text-foreground">تفاصيل المنتجات</h3>
              <div className="space-y-2">
                {matchedOrder.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-foreground">
                        {item.productName}
                      </span>
                      <span className="text-xs text-muted-foreground mr-2">
                        (<span className="finance-numbers">{item.sizeLabel}</span> ×{" "}
                        <span className="finance-numbers">{item.quantity}</span>)
                      </span>
                    </div>
                    <MoneyDisplay
                      amount={item.unitPrice * item.quantity}
                      currency={config.currency}
                      className="font-semibold shrink-0"
                    />
                  </div>
                ))}
              </div>
              <div className="pt-2.5 border-t border-border-subtle flex items-center justify-between text-sm font-bold">
                <span>الإجمالي</span>
                <MoneyDisplay
                  amount={matchedOrder.total}
                  currency={config.currency}
                  className="text-base text-primary"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <Suspense fallback={null}>
        {invoiceOpen && matchedOrder && (
          <InvoicePreviewDialog
            order={matchedOrder}
            config={config}
            open={invoiceOpen}
            onOpenChange={setInvoiceOpen}
          />
        )}
      </Suspense>
    </div>
  );
}
