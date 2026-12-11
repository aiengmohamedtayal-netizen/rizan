import { Suspense, lazy, useMemo, useState } from "react";
import {
  ShoppingCart,
  Phone,
  MapPin,
  Trash2,
  FileText,
  FileDown,
  MessageCircle,
  Copy,
  Gift,
  Tag,
  Search,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

const InvoicePreviewDialog = lazy(() =>
  import("@/components/InvoicePreviewDialog").then((m) => ({
    default: m.InvoicePreviewDialog,
  }))
);

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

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

export function AdminOrdersPage() {
  const { orders, config, updateOrderStatus, deleteOrder } = useStore();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewOrder, setPreviewOrder] = useState<Order | null>(null);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        o.customer.governorate.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const handleExportCsv = () => {
    if (filteredOrders.length === 0) {
      toast.info("لا توجد طلبات لتصديرها");
      return;
    }
    const headers = [
      "رقم الطلب",
      "التاريخ",
      "الحالة",
      "اسم العميل",
      "رقم الهاتف",
      "المحافظة",
      "العنوان",
      "المنتجات",
      "المجموع الفرعي",
      "الخصم",
      "الشحن",
      "الإجمالي",
      "الملاحظات",
    ];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      o.createdAt.slice(0, 19).replace("T", " "),
      ORDER_STATUS_LABELS[o.status],
      o.customer.fullName,
      o.customer.phone,
      o.customer.governorate,
      o.customer.address,
      o.items
        .map((i) => `${i.productName} (${i.sizeLabel}) x${i.quantity}`)
        .join(" | "),
      o.subtotal,
      o.discountAmount ?? 0,
      o.shippingFee,
      o.total,
      o.customer.notes ?? "",
    ]);
    const csv =
      "\uFEFF" +
      [headers, ...rows]
        .map((r) => r.map(escapeCsvCell).join(","))
        .join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rizan-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`تم تصدير ${filteredOrders.length} طلب إلى ملف CSV`);
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    await updateOrderStatus(orderId, nextStatus);
    toast.success(`تم تحديث حالة الطلب إلى "${ORDER_STATUS_LABELS[nextStatus]}"`);
  };

  const handleDelete = async (orderId: string, orderNumber: string) => {
    if (!window.confirm(`هل أنت متأكد من حذف الطلب ${orderNumber}؟`)) return;
    await deleteOrder(orderId);
    toast.success(`تم حذف الطلب ${orderNumber}`);
  };

  const handleCopyTrackLink = async (orderNumber: string) => {
    const url = `${window.location.origin}/track-order?id=${encodeURIComponent(orderNumber)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("تم نسخ رابط تتبع الطلب");
    } catch {
      toast.error("تعذر نسخ الرابط");
    }
  };

  const handleSendWhatsAppTrack = (order: Order) => {
    const msg = buildOrderTrackingWhatsAppMessage(
      order,
      config.storeName,
      window.location.origin
    );
    const url = buildWhatsAppUrl(order.customer.phone, msg);
    if (!url) {
      toast.error("رقم هاتف العميل غير صالح للإرسال");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">إدارة الطلبات</h1>
          <p className="text-sm text-muted-foreground mt-1">
            متابعة طلبات العملاء وتحديث حالة التجهيز والشحن
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-60">
            <Search className="h-4 w-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث برقم الطلب أو الهاتف أو الاسم..."
              className="pr-9"
            />
          </div>

          <div className="w-full sm:w-48">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="تصفية حسب الحالة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الحالات ({orders.length})</SelectItem>
                {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                  <SelectItem key={st} value={st}>
                    {ORDER_STATUS_LABELS[st]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleExportCsv}
            disabled={filteredOrders.length === 0}
          >
            <Download className="h-4 w-4" />
            <span>تصدير CSV</span>
          </Button>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="finance-card p-12 text-center flex flex-col items-center justify-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center text-primary">
            <ShoppingCart className="h-7 w-7" />
          </div>
          <div className="space-y-1 max-w-sm">
            <h2 className="text-base font-bold text-foreground">
              {orders.length === 0
                ? "لا توجد طلبات واردة حالياً"
                : "لا توجد طلبات بهذه الحالة"}
            </h2>
            <p className="text-xs text-muted-foreground">
              ستظهر هنا كل الطلبات الجديدة التي يُرسلها العملاء عبر صفحة إتمام الطلب.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <div key={order.id} className="finance-card p-4 sm:p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-border-subtle">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="finance-numbers text-base font-bold text-foreground">
                      {order.orderNumber}
                    </span>
                    <Badge variant={STATUS_BADGE_VARIANT[order.status]}>
                      {ORDER_STATUS_LABELS[order.status]}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDateArabic(order.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSendWhatsAppTrack(order)}
                    title="إرسال حالة ورابط التتبع عبر واتساب"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-primary" />
                    <span>واتساب</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyTrackLink(order.orderNumber)}
                    title="نسخ رابط تتبع الطلب"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>رابط التتبع</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewOrder(order)}
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    <span>فاتورة PDF</span>
                  </Button>

                  <Select
                    value={order.status}
                    onValueChange={(v) =>
                      handleStatusChange(order.id, v as OrderStatus)
                    }
                  >
                    <SelectTrigger className="flex-1 sm:flex-none min-w-[140px] sm:w-40 h-9 text-xs">
                      <SelectValue />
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
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(order.id, order.orderNumber)}
                    title="حذف الطلب"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Customer Info */}
                <div className="lg:col-span-5 finance-card-soft p-4 space-y-2 text-xs">
                  <p className="text-sm font-bold text-foreground">
                    {order.customer.fullName}
                  </p>
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="finance-numbers">{order.customer.phone}</span>
                  </p>
                  <p className="flex items-start gap-2 text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                    <span>
                      {order.customer.governorate} — {order.customer.address}
                    </span>
                  </p>
                  {order.customer.notes && (
                    <p className="flex items-start gap-2 text-muted-foreground pt-1 border-t border-border-subtle">
                      <FileText className="h-3.5 w-3.5 text-warning shrink-0 mt-0.5" />
                      <span>{order.customer.notes}</span>
                    </p>
                  )}
                  {order.giftWrap?.enabled && (
                    <div className="pt-1 border-t border-border-subtle space-y-1 text-foreground">
                      <p className="flex items-center gap-1.5 font-semibold">
                        <Gift className="h-3.5 w-3.5 text-[#ECA43B]" />
                        <span>تغليف هدية فاخر</span>
                      </p>
                      {order.giftWrap.message && (
                        <p className="text-muted-foreground">
                          رسالة الإهداء: {order.giftWrap.message}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Ordered Items */}
                <div className="lg:col-span-7 finance-card-soft p-4 space-y-3">
                  <div className="space-y-2">
                    {order.items.map((item, idx) => (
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
                          className="text-sm font-semibold shrink-0"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="pt-2.5 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-3">
                      <span>
                        الشحن:{" "}
                        {order.shippingFee === 0 ? (
                          <span className="text-success font-medium">مجاني</span>
                        ) : (
                          <MoneyDisplay
                            amount={order.shippingFee}
                            currency={config.currency}
                            className="text-foreground"
                          />
                        )}
                      </span>
                      {order.discountAmount && order.discountAmount > 0 && (
                        <span className="inline-flex items-center gap-1 text-success font-medium">
                          <Tag className="h-3 w-3" />
                          <span>خصم {order.couponCode}:</span>
                          <MoneyDisplay
                            amount={order.discountAmount}
                            currency={config.currency}
                          />
                        </span>
                      )}
                      {order.giftWrap?.enabled && (
                        <span>
                          تغليف:{" "}
                          <MoneyDisplay
                            amount={order.giftWrap.fee}
                            currency={config.currency}
                            className="text-foreground"
                          />
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                      <span>الإجمالي:</span>
                      <MoneyDisplay
                        amount={order.total}
                        currency={config.currency}
                        className="text-base text-primary"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Suspense fallback={null}>
        {previewOrder && (
          <InvoicePreviewDialog
            order={previewOrder}
            config={config}
            open={Boolean(previewOrder)}
            onOpenChange={(open) => {
              if (!open) setPreviewOrder(null);
            }}
          />
        )}
      </Suspense>
    </div>
  );
}
