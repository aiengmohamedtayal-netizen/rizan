import { useMemo } from "react";
import { useLocation } from "wouter";
import {
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  ArrowLeft,
  Sparkles,
  MessageCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { MoneyDisplay } from "@/components/MoneyDisplay";
import { StepProgressCard } from "@/components/StepProgressCard";
import { useStore } from "@/context/StoreContext";
import { buildCartWhatsAppMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

export function CartDrawer() {
  const {
    config,
    products,
    cart,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
  } = useStore();
  const [, setLocation] = useLocation();

  const freeShippingThreshold = config.freeShippingThreshold;
  const freeShippingRemaining =
    freeShippingThreshold > 0
      ? Math.max(0, freeShippingThreshold - cartSubtotal)
      : 0;
  const freeShippingProgress =
    freeShippingThreshold > 0
      ? Math.min(100, Math.round((cartSubtotal / freeShippingThreshold) * 100))
      : 0;

  const shippingFee =
    cart.length === 0
      ? 0
      : freeShippingThreshold > 0 && cartSubtotal >= freeShippingThreshold
      ? 0
      : config.flatShippingRate;
  const total = cartSubtotal + shippingFee;

  // Smart upsell suggestions: published in-stock products not already in cart (preferring affordable items)
  const upsellProducts = useMemo(() => {
    const cartProductIds = new Set(cart.map((c) => c.productId));
    return products
      .filter((p) => {
        if (!p.published || cartProductIds.has(p.id)) return false;
        return p.variants.some((v) => v.stock > 0);
      })
      .sort((a, b) => {
        const minA = Math.min(...a.variants.map((v) => v.price));
        const minB = Math.min(...b.variants.map((v) => v.price));
        return minA - minB;
      })
      .slice(0, 2);
  }, [products, cart]);

  const handleWhatsAppCart = () => {
    if (!config.whatsappNumber) {
      toast.info("يرجى إتمام الطلب من صفحة الدفع؛ رقم واتساب المتجر غير مضاف حالياً");
      return;
    }
    const msg = buildCartWhatsAppMessage(
      cart,
      cartSubtotal,
      shippingFee,
      total,
      config.currency,
      config.storeName
    );
    const url = buildWhatsAppUrl(config.whatsappNumber, msg);
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      <SheetContent side="left" className="p-0 flex flex-col">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" />
            <span>سلة المشتريات</span>
            <span className="finance-numbers text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
              {cartCount}
            </span>
          </SheetTitle>
          <SheetDescription>
            راجع اختياراتك العطرية قبل إتمام الطلب
          </SheetDescription>
        </SheetHeader>

        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center text-muted-foreground">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <div>
              <p className="font-semibold text-foreground">السلة فارغة حالياً</p>
              <p className="text-xs text-muted-foreground mt-1">
                أضف عطرك المفضل من المتجر ليظهر هنا
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                setCartOpen(false);
                setLocation("/shop");
              }}
            >
              تصفح المتجر
            </Button>
          </div>
        ) : (
          <>
            <div className="px-4 pt-3 pb-1 border-b border-border-subtle bg-surface-subtle/60">
              <StepProgressCard
                currentStep={1}
                compact
                className="border-0 bg-transparent px-1 py-1"
              />
            </div>

            {freeShippingThreshold > 0 && (
              <div className="px-5 py-3.5 bg-surface-subtle border-b border-border-subtle space-y-2 text-xs">
                {freeShippingRemaining === 0 ? (
                  <p className="text-success font-semibold flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#ECA43B]" />
                    <span>تهانينا! حصلت على شحن مجاني لهذا الطلب</span>
                  </p>
                ) : (
                  <p className="text-muted-foreground flex items-center flex-wrap gap-1">
                    <span>متبقي</span>
                    <MoneyDisplay
                      amount={freeShippingRemaining}
                      currency={config.currency}
                      className="font-semibold text-foreground"
                    />
                    <span>للحصول على شحن مجاني</span>
                  </p>
                )}

                <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300 bg-gradient-to-l from-primary to-[#ECA43B]"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3">
              {cart.map((item) => (
                <div
                  key={`${item.productId}_${item.variantId}`}
                  className="finance-card-soft p-3 flex gap-3 items-center"
                >
                  <div className="h-16 w-16 rounded-lg overflow-hidden bg-surface border border-border-subtle shrink-0 flex items-center justify-center">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.productName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ShoppingBag className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {item.productName}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <span className="finance-numbers">{item.sizeLabel}</span>
                      <span>•</span>
                      <MoneyDisplay
                        amount={item.unitPrice}
                        currency={config.currency}
                      />
                    </div>

                    <div className="flex items-center justify-between mt-2.5">
                      <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(
                              item.productId,
                              item.variantId,
                              item.quantity - 1
                            )
                          }
                          className="h-9 w-9 rounded-md flex items-center justify-center hover:bg-secondary pressable cursor-pointer"
                          aria-label="تقليل الكمية"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="finance-numbers text-xs font-semibold px-2">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(
                              item.productId,
                              item.variantId,
                              item.quantity + 1
                            )
                          }
                          className="h-9 w-9 rounded-md flex items-center justify-center hover:bg-secondary pressable cursor-pointer"
                          aria-label="زيادة الكمية"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          removeFromCart(item.productId, item.variantId)
                        }
                        className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                        aria-label="إزالة من السلة"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {/* Smart Upsell Suggestions */}
              {upsellProducts.length > 0 && (
                <div className="pt-3 mt-3 border-t border-border-subtle space-y-2.5">
                  <p className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#ECA43B]" />
                    <span>أكمل طلبك بعطر مميز</span>
                  </p>
                  <div className="space-y-2">
                    {upsellProducts.map((prod) => {
                      const availableVariant =
                        prod.variants.find((v) => v.stock > 0) || prod.variants[0];
                      if (!availableVariant) return null;
                      return (
                        <div
                          key={prod.id}
                          className="rounded-xl border border-border-subtle bg-surface p-2.5 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="h-11 w-11 rounded-lg overflow-hidden bg-surface-subtle border border-border-subtle shrink-0">
                              {prod.mainImage ? (
                                <img
                                  src={prod.mainImage}
                                  alt={prod.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : null}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground truncate">
                                {prod.name}
                              </p>
                              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                <span className="finance-numbers">
                                  {availableVariant.sizeLabel}
                                </span>
                                <span>•</span>
                                <MoneyDisplay
                                  amount={availableVariant.price}
                                  currency={config.currency}
                                  className="font-semibold text-primary"
                                />
                              </div>
                            </div>
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 px-2.5 text-xs shrink-0"
                            onClick={() => {
                              addToCart({
                                productId: prod.id,
                                variantId: availableVariant.id,
                                productName: prod.name,
                                sizeLabel: availableVariant.sizeLabel,
                                unitPrice: availableVariant.price,
                                quantity: 1,
                                image: prod.mainImage || "",
                              });
                              toast.success(`تمت إضافة "${prod.name}" إلى السلة`);
                            }}
                          >
                            + أضف
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] border-t border-border-subtle bg-surface space-y-3">
              <div className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>المجموع الفرعي</span>
                  <MoneyDisplay
                    amount={cartSubtotal}
                    currency={config.currency}
                    className="text-foreground"
                  />
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>الشحن</span>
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
                <div className="flex items-center justify-between font-bold text-base pt-2 border-t border-border-subtle">
                  <span>الإجمالي</span>
                  <MoneyDisplay
                    amount={total}
                    currency={config.currency}
                    className="text-foreground"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Button
                  className="w-full"
                  size="lg"
                  onClick={() => {
                    setCartOpen(false);
                    setLocation("/checkout");
                  }}
                >
                  <span>إتمام الطلب</span>
                  <ArrowLeft className="h-4 w-4" />
                </Button>

                {config.whatsappNumber && (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={handleWhatsAppCart}
                  >
                    <MessageCircle className="h-4 w-4 text-primary" />
                    <span>اطلب السلة عبر واتساب</span>
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
