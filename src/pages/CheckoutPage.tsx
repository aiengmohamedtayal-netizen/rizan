import React, { Suspense, lazy, useState } from "react";
import { Link } from "wouter";
import {
  CheckCircle2,
  ShoppingBag,
  ArrowRight,
  Truck,
  FileDown,
  Tag,
  Gift,
  X,
  Wallet,
  MessageCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MoneyDisplay } from "@/components/MoneyDisplay";
import { StepProgressCard } from "@/components/StepProgressCard";
import { useStore } from "@/context/StoreContext";
import {
  EGYPT_GOVERNORATES,
  PAYMENT_METHOD_OPTIONS,
  isValidEgyptianMobile,
  normalizeEgyptianPhone,
  type PaymentMethodKey,
} from "@/lib/egypt";
import {
  buildOrderConfirmationWhatsAppMessage,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import type { Order } from "@/types/store";

const InvoicePreviewDialog = lazy(() =>
  import("@/components/InvoicePreviewDialog").then((m) => ({
    default: m.InvoicePreviewDialog,
  }))
);

export function CheckoutPage() {
  const { config, cart, cartSubtotal, placeOrder, validateCouponAsync } = useStore();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [governorate, setGovernorate] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("cod");
  const [notes, setNotes] = useState("");

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);

  // Gift wrap state
  const [giftWrapEnabled, setGiftWrapEnabled] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - discountAmount);
  const giftWrapFee = giftWrapEnabled ? config.giftWrapFee || 0 : 0;

  const shippingFee =
    cart.length === 0
      ? 0
      : config.freeShippingThreshold > 0 &&
        discountedSubtotal >= config.freeShippingThreshold
      ? 0
      : config.flatShippingRate;

  const total = discountedSubtotal + giftWrapFee + shippingFee;

  const handleApplyCoupon = async () => {
    const res = await validateCouponAsync(couponInput, cartSubtotal);
    if (!res.valid) {
      toast.error(res.error);
      return;
    }
    setAppliedCoupon({
      code: res.coupon.code,
      discountAmount: res.discountAmount,
    });
    toast.success(`تم تطبيق كود الخصم (${res.coupon.code})`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !governorate.trim() || !address.trim()) {
      toast.error("يرجى استكمال جميع بيانات الشحن المطلوبة");
      return;
    }
    if (!isValidEgyptianMobile(phone)) {
      setPhoneError(
        "يرجى إدخال رقم موبايل مصري صحيح مكون من 11 رقماً يبدأ بـ 010 أو 011 أو 012 أو 015"
      );
      toast.error("رقم الموبايل المصري غير صحيح");
      return;
    }
    setPhoneError("");
    const normalizedPhone = normalizeEgyptianPhone(phone);
    const paymentLabel =
      PAYMENT_METHOD_OPTIONS.find((m) => m.key === paymentMethod)?.label ||
      "الدفع عند الاستلام (COD)";
    const combinedNotes = [
      `طريقة الدفع: ${paymentLabel}`,
      notes.trim(),
    ]
      .filter(Boolean)
      .join(" | ");

    setSubmitting(true);
    try {
      const order = await placeOrder(
        {
          fullName: fullName.trim(),
          phone: normalizedPhone,
          governorate: governorate.trim(),
          address: address.trim(),
          notes: combinedNotes,
        },
        {
          couponCode: appliedCoupon ? appliedCoupon.code : undefined,
          giftWrap: giftWrapEnabled
            ? { enabled: true, message: giftMessage.trim() || undefined }
            : undefined,
        }
      );
      setCompletedOrder(order);
      toast.success(`تم تسجيل طلبك بنجاح (${order.orderNumber})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر إتمام الطلب");
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrder) {
    const selectedPaymentLabel =
      PAYMENT_METHOD_OPTIONS.find((m) => m.key === paymentMethod)?.label ||
      "الدفع عند الاستلام (COD)";
    const confirmWaUrl = config.whatsappNumber
      ? buildWhatsAppUrl(
          config.whatsappNumber,
          buildOrderConfirmationWhatsAppMessage(
            completedOrder,
            config.currency,
            config.storeName,
            selectedPaymentLabel
          )
        )
      : null;

    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <StepProgressCard
          currentStep={3}
          title="تم إكمال جميع خطوات الطلب"
          subtitle="تم تسجيل طلبك بنجاح وفاتورة PDF جاهزة للتحميل والطباعة"
        />

        <div className="finance-card p-8 sm:p-10 text-center space-y-5">
          <div className="h-16 w-16 rounded-2xl bg-success/15 text-success border border-success/30 flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-foreground">
              تم استلام طلبك بنجاح
            </h1>
            <p className="text-sm text-muted-foreground">
              شكراً لطلبك من {config.storeName}. تم تأكيد استلام طلبك وسنتواصل معك قريباً لتأكيد التوصيل.
            </p>
          </div>
          <div className="finance-card-soft p-4 inline-flex flex-col items-center gap-1 min-w-52">
            <span className="text-xs text-muted-foreground">رقم الطلب</span>
            <span className="finance-numbers text-lg font-bold text-primary">
              {completedOrder.orderNumber}
            </span>
            <MoneyDisplay
              amount={completedOrder.total}
              currency={config.currency}
              className="text-sm font-semibold text-foreground"
            />
            <span className="text-[11px] text-muted-foreground mt-0.5">
              {selectedPaymentLabel}
            </span>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {confirmWaUrl && (
              <Button asChild>
                <a href={confirmWaUrl} target="_blank" rel="noreferrer">
                  <MessageCircle className="h-4 w-4" />
                  <span>تأكيد الطلب عبر واتساب</span>
                </a>
              </Button>
            )}
            <Button
              variant={confirmWaUrl ? "outline" : "default"}
              onClick={() => setInvoiceOpen(true)}
            >
              <FileDown className="h-4 w-4" />
              <span>عرض / تحميل الفاتورة PDF</span>
            </Button>
            <Button asChild variant="outline">
              <Link
                href={`/track-order?id=${encodeURIComponent(
                  completedOrder.orderNumber
                )}`}
              >
                تتبع حالة طلبك
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/shop">متابعة التسوق</Link>
            </Button>
          </div>
        </div>

        <Suspense fallback={null}>
          {invoiceOpen && (
            <InvoicePreviewDialog
              order={completedOrder}
              config={config}
              open={invoiceOpen}
              onOpenChange={setInvoiceOpen}
            />
          )}
        </Suspense>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="finance-card p-10 text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center mx-auto text-muted-foreground">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-foreground">سلة المشتريات فارغة</h1>
          <p className="text-sm text-muted-foreground">
            أضف عطراً إلى السلة أولاً لتتمكن من إتمام الطلب.
          </p>
          <Button asChild>
            <Link href="/shop">
              <ArrowRight className="h-4 w-4" />
              <span>تصفح العطور</span>
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
          إتمام الطلب
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          أدخل بيانات التوصيل لتأكيد طلبك
        </p>
      </div>

      {/* Live Order Step Progress (Step 3: Shipping Details) */}
      <StepProgressCard
        currentStep={2}
        title="مسار إتمام طلبك"
        subtitle="الخطوة الحالية: إدخال بيانات الشحن لتأكيد الطلب واستخراج الفاتورة"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 finance-card p-4 sm:p-6 space-y-5"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-border-subtle">
            <Truck className="h-5 w-5 text-primary" />
            <h2 className="text-base font-bold text-foreground">بيانات الشحن</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">الاسم الكامل *</Label>
              <Input
                id="fullName"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: أحمد محمود"
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">رقم الموبايل المصري *</Label>
              <Input
                id="phone"
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (phoneError) setPhoneError("");
                }}
                placeholder="010 / 011 / 012 / 015..."
                className="finance-numbers text-right h-11"
              />
              {phoneError ? (
                <p className="text-[11px] text-destructive">{phoneError}</p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  11 رقماً يبدأ بـ 010 أو 011 أو 012 أو 015
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="governorate">المحافظة *</Label>
            <Select value={governorate} onValueChange={setGovernorate}>
              <SelectTrigger id="governorate" className="w-full h-11">
                <SelectValue placeholder="اختر المحافظة (27 محافظة مصرية)" />
              </SelectTrigger>
              <SelectContent>
                {EGYPT_GOVERNORATES.map((gov) => (
                  <SelectItem key={gov} value={gov}>
                    {gov}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">العنوان بالتفصيل *</Label>
            <Textarea
              id="address"
              required
              autoComplete="street-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="المدينة / المنطقة، اسم الشارع، رقم العمارة، الدور، علامة مميزة..."
            />
          </div>

          {/* Payment Method Selection */}
          <div className="space-y-3 pt-1">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <Wallet className="h-4 w-4 text-primary" />
              <span>طريقة الدفع</span>
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {PAYMENT_METHOD_OPTIONS.map((method) => {
                const selected = paymentMethod === method.key;
                return (
                  <button
                    key={method.key}
                    type="button"
                    onClick={() => setPaymentMethod(method.key)}
                    className={cn(
                      "rounded-xl p-3.5 text-right border transition-all pressable cursor-pointer space-y-1",
                      selected
                        ? "border-primary bg-secondary/80"
                        : "border-border-subtle bg-surface-subtle hover:border-border"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground">
                        {method.label}
                      </span>
                      <span
                        className={cn(
                          "h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
                          selected ? "border-primary" : "border-muted-foreground/40"
                        )}
                      >
                        {selected && (
                          <span className="h-2 w-2 rounded-full bg-primary" />
                        )}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {method.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gift Wrap & Card Option */}
          <div className="finance-card-soft p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-secondary flex items-center justify-center text-primary shrink-0">
                  <Gift className="h-4 w-4 text-[#ECA43B]" />
                </div>
                <div>
                  <Label className="text-sm font-semibold">
                    تغليف هدية فاخر وكارت إهداء
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    إضافة تغليف أنيق برسالة خاصة (+
                    <span className="finance-numbers">{config.giftWrapFee}</span>{" "}
                    {config.currency})
                  </p>
                </div>
              </div>
              <Switch
                checked={giftWrapEnabled}
                onCheckedChange={setGiftWrapEnabled}
              />
            </div>

            {giftWrapEnabled && (
              <div className="space-y-1.5 pt-2 border-t border-border-subtle">
                <Label htmlFor="giftMessage" className="text-xs">
                  رسالة كارت الإهداء (اختياري)
                </Label>
                <Textarea
                  id="giftMessage"
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="اكتب رسالتك هنا لتُطبع مع الهدية..."
                  className="min-h-[70px]"
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">ملاحظات إضافية (اختياري)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ملاحظات للتوصيل أو وقت الاستلام المناسب..."
            />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? "جاري تأكيد الطلب..." : "تأكيد الطلب الآن"}
          </Button>
        </form>

        {/* Order Summary */}
        <aside className="lg:col-span-5 finance-card p-4 sm:p-6 space-y-5">
          <h2 className="text-base font-bold text-foreground pb-3 border-b border-border-subtle">
            ملخص الطلب
          </h2>

          <div className="space-y-3">
            {cart.map((item) => (
              <div
                key={`${item.productId}_${item.variantId}`}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate">
                    {item.productName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    <span className="finance-numbers">{item.sizeLabel}</span> ×{" "}
                    <span className="finance-numbers">{item.quantity}</span>
                  </p>
                </div>
                <MoneyDisplay
                  amount={item.unitPrice * item.quantity}
                  currency={config.currency}
                  className="font-semibold shrink-0"
                />
              </div>
            ))}
          </div>

          {/* Coupon Code Box */}
          <div className="pt-3 border-t border-border-subtle space-y-2.5">
            <Label className="text-xs flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-primary" />
              <span>هل لديك كود خصم؟</span>
            </Label>

            {appliedCoupon ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/40 bg-secondary/70 px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="finance-numbers">
                    {appliedCoupon.code}
                  </Badge>
                  <span className="text-foreground font-medium">
                    خصم <MoneyDisplay amount={discountAmount} currency={config.currency} />
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput("");
                  }}
                  className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                  aria-label="إزالة الكوبون"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="أدخل كود الخصم (مثال: RIZAN10)"
                  autoComplete="off"
                  autoCapitalize="characters"
                  className="finance-numbers text-right uppercase h-11"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 px-4 shrink-0"
                  onClick={handleApplyCoupon}
                >
                  تطبيق
                </Button>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-border-subtle space-y-2 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>المجموع الفرعي</span>
              <MoneyDisplay
                amount={cartSubtotal}
                currency={config.currency}
                className="text-foreground"
              />
            </div>

            {discountAmount > 0 && (
              <div className="flex justify-between text-success font-medium">
                <span>الخصم ({appliedCoupon?.code})</span>
                <span className="currency-ltr">
                  -<MoneyDisplay amount={discountAmount} currency={config.currency} />
                </span>
              </div>
            )}

            {giftWrapEnabled && (
              <div className="flex justify-between text-muted-foreground">
                <span>تغليف هدية فاخر</span>
                <MoneyDisplay
                  amount={giftWrapFee}
                  currency={config.currency}
                  className="text-foreground"
                />
              </div>
            )}

            <div className="flex justify-between text-muted-foreground">
              <span>رسوم الشحن</span>
              {shippingFee === 0 ? (
                <span className="text-success font-medium">مجاني</span>
              ) : (
                <MoneyDisplay
                  amount={shippingFee}
                  currency={config.currency}
                  className="text-foreground"
                />
              )}
            </div>

            <div className="flex justify-between text-base font-bold pt-2 border-t border-border-subtle">
              <span>الإجمالي المطلوب</span>
              <MoneyDisplay
                amount={total}
                currency={config.currency}
                className="text-foreground"
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
