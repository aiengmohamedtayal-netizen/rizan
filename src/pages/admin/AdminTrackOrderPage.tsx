import React, { Suspense, lazy, useMemo, useState } from "react";
import {
  Search,
  PackageCheck,
  Clock,
  Box,
  Truck,
  CheckCircle2,
  XCircle,
  Phone,
  MapPin,
  FileDown,
  FileText,
  MessageCircle,
  Copy,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MoneyDisplay } from "@/components/MoneyDisplay";
import { useStore } from "@/context/StoreContext";
import { formatDateArabic } from "@/lib/format";
import {
  buildOrderTrackingWhatsAppMessage,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";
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
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "new", label: "جديد", icon: Clock },
  { key: "preparing", label: "قيد التجهيز", icon: Box },
  { key: "shipped", label: "تم الشحن", icon: Truck },
  { key: "completed", label: "مكتمل", icon: CheckCircle2 },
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

function findAdminOrder(orders: Order[], raw: string): Order | null {
  const q = raw.trim().toLowerCase();
  if (!q) return null;
  const numericOnly = q.replace(/^ord-?/i, "");
  return (
    orders.find((o) => {
      const num = o.orderNumber.toLowerCase();
      const id = o.id.toLowerCase();
      const phone = o.customer.phone.toLowerCase();
      return (
        num === q ||
        id === q ||
        num === `ord-${numericOnly}` ||
        num.replace("ord-", "") === numericOnly ||
        phone.includes(q)
      );
    }) ?? null
  );
}

export function AdminTrackOrderPage() {
  const { orders, config, updateOrderStatus } = useStore();
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  const matchedOrder = useMemo(
    () => findAdminOrder(orders, submittedQuery),
    [orders, submittedQuery]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(query.trim());
  };

  const handleQuickPick = (orderNumber: string) => {
    setQuery(orderNumber);
    setSubmittedQuery(orderNumber);
  };

  const handleStatusChange = async (nextStatus: OrderStatus) => {
    if (!matchedOrder) return;
    await updateOrderStatus(matchedOrder.id, nextStatus);
    toast.success(
      `تم تحديث حالة الطلب ${matchedOrder.orderNumber} إلى «${ORDER_STATUS_LABELS[nextStatus]}»`
    );
  };

  const currentStepIndex = matchedOrder
    ? STEPS.findIndex((s) => s.key === matchedOrder.status)
    : -1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">تتبع حالة الطلب</h1>
        <p className="text-sm text-muted-foreground mt-1">
          ابحث برقم الطلب أو رقم هاتف العميل لمتابعة حالته وتحديثها مباشرة
        </p>
      </div>

      {/* Search Box */}
      <form
        onSubmit={handleSubmit}
        className="finance-card p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-muted-foreground absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="أدخل رقم الطلب (ORD-1001) أو رقم الهاتف..."
              className="pr-10 h-11 finance-numbers text-right"
            />
          </div>
          <Button type="submit" size="lg" className="sm:min-w-36">
            <PackageCheck className="h-4 w-4" />
            <span>بحث عن الطلب</span>
          </Button>
        </div>

        {/* Quick-access chips for recent orders */}
        {orders.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border-subtle">
            <span className="text-xs text-muted-foreground">أحدث الطلبات:</span>
            {orders.slice(0, 8).map((ord) => (
              <button
                key={ord.id}
                type="button"
                onClick={() => handleQuickPick(ord.orderNumber)}
                className={cn(
                  "finance-numbers text-xs px-2.5 py-1 rounded-lg border transition-colors pressable cursor-pointer",
                  matchedOrder?.id === ord.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface-subtle text-foreground hover:bg-secondary"
                )}
              >
                {ord.orderNumber}
              </button>
            ))}
          </div>
        )}
      </form>

      {/* Not Found */}
      {submittedQuery && !matchedOrder && (
        <div className="finance-card p-10 text-center space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-destructive/15 text-destructive border border-destructive/30 flex items-center justify-center mx-auto">
            <XCircle className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-foreground">
            لم يتم العثور على طلب مطابق لـ «{submittedQuery}»
          </h2>
          <p className="text-xs text-muted-foreground">
            تأكد من رقم الطلب أو رقم الهاتف، أو اختر أحد الطلبات الحديثة من الأعلى.
          </p>
        </div>
      )}

      {/* Matched Order Details & Live Status Control */}
      {matchedOrder && (
        <div className="finance-card p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-border-subtle">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="finance-numbers text-xl font-bold text-foreground">
                  {matchedOrder.orderNumber}
                </span>
                <Badge variant={STATUS_BADGE_VARIANT[matchedOrder.status]}>
                  {ORDER_STATUS_LABELS[matchedOrder.status]}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                تاريخ الإنشاء: {formatDateArabic(matchedOrder.createdAt)} • آخر
                تحديث: {formatDateArabic(matchedOrder.updatedAt)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={matchedOrder.status}
                onValueChange={(v) => handleStatusChange(v as OrderStatus)}
              >
                <SelectTrigger className="w-44 h-9 text-xs">
                  <SelectValue placeholder="تغيير الحالة" />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map(
                    (st) => (
                      <SelectItem key={st} value={st}>
                        {ORDER_STATUS_LABELS[st]}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const msg = buildOrderTrackingWhatsAppMessage(
                    matchedOrder,
                    config.storeName,
                    window.location.origin
                  );
                  const url = buildWhatsAppUrl(matchedOrder.customer.phone, msg);
                  if (!url) {
                    toast.error("رقم هاتف العميل غير صالح");
                    return;
                  }
                  window.open(url, "_blank", "noopener,noreferrer");
                }}
              >
                <MessageCircle className="h-4 w-4 text-primary" />
                <span>إرسال التتبع واتساب</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const link = `${window.location.origin}/track-order?id=${encodeURIComponent(
                    matchedOrder.orderNumber
                  )}`;
                  try {
                    await navigator.clipboard.writeText(link);
                    toast.success("تم نسخ رابط تتبع الطلب");
                  } catch {
                    toast.error("تعذر نسخ الرابط");
                  }
                }}
              >
                <Copy className="h-4 w-4" />
                <span>نسخ رابط التتبع</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setInvoiceOpen(true)}
              >
                <FileDown className="h-4 w-4" />
                <span>فاتورة PDF</span>
              </Button>
            </div>
          </div>

          {/* Interactive Progress Stepper */}
          {matchedOrder.status === "cancelled" ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex items-center gap-3">
              <XCircle className="h-5 w-5 text-destructive shrink-0" />
              <span className="text-sm font-semibold text-foreground">
                الطلب ملغي — يمكنك إعادة تنشيطه بتغيير الحالة من القائمة أعلاه.
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                const isDone = idx <= currentStepIndex;
                const isCurrent = idx === currentStepIndex;
                return (
                  <button
                    key={step.key}
                    type="button"
                    onClick={() => handleStatusChange(step.key)}
                    className={cn(
                      "rounded-xl p-3.5 border text-right transition-colors pressable cursor-pointer space-y-2",
                      isCurrent
                        ? "border-primary bg-secondary/80"
                        : isDone
                        ? "border-primary/40 bg-surface-subtle"
                        : "border-border-subtle bg-surface-subtle/50 opacity-65 hover:opacity-100"
                    )}
                    title={`تحديث الحالة إلى ${step.label}`}
                  >
                    <div
                      className={cn(
                        "h-8 w-8 rounded-lg flex items-center justify-center",
                        isDone
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-muted-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <p className="text-sm font-bold text-foreground">
                      {step.label}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {/* Customer & Items */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 finance-card-soft p-4 space-y-2 text-xs">
              <p className="text-sm font-bold text-foreground">
                {matchedOrder.customer.fullName}
              </p>
              <p className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="finance-numbers">
                  {matchedOrder.customer.phone}
                </span>
              </p>
              <p className="flex items-start gap-2 text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                <span>
                  {matchedOrder.customer.governorate} —{" "}
                  {matchedOrder.customer.address}
                </span>
              </p>
              {matchedOrder.customer.notes && (
                <p className="flex items-start gap-2 text-muted-foreground pt-2 border-t border-border-subtle">
                  <FileText className="h-3.5 w-3.5 text-warning shrink-0 mt-0.5" />
                  <span>{matchedOrder.customer.notes}</span>
                </p>
              )}
            </div>

            <div className="lg:col-span-7 finance-card-soft p-4 space-y-3">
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
                        (<span className="finance-numbers">{item.sizeLabel}</span>{" "}
                        × <span className="finance-numbers">{item.quantity}</span>)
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
