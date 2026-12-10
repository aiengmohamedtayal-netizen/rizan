import { useMemo } from "react";
import { Link } from "wouter";
import {
  Package,
  Layers,
  ShoppingCart,
  TrendingUp,
  Plus,
  Palette,
  ArrowLeft,
  AlertTriangle,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MoneyDisplay } from "@/components/MoneyDisplay";
import { AdminRevenueStatCard } from "@/components/admin/AdminRevenueStatCard";
import { OdometerNumber } from "@/components/admin/OdometerNumber";
import { useStore } from "@/context/StoreContext";
import { formatDateArabic } from "@/lib/format";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/types/store";

export function AdminDashboardPage() {
  const { config, products, categories, orders, reviews } = useStore();

  const activeCategories = categories.filter((c) => c.visible).length;
  const newOrders = orders.filter((o) => o.status === "new").length;
  const pendingReviews = reviews.filter((r) => !r.approved).length;

  const nonCancelledOrders = useMemo(
    () => orders.filter((o) => o.status !== "cancelled"),
    [orders]
  );

  const totalSales = useMemo(
    () => nonCancelledOrders.reduce((sum, o) => sum + o.total, 0),
    [nonCancelledOrders]
  );

  // Top selling perfumes
  const topSelling = useMemo(() => {
    const map = new Map<
      string,
      { name: string; qty: number; revenue: number }
    >();
    for (const ord of nonCancelledOrders) {
      for (const item of ord.items) {
        const prev = map.get(item.productId) || {
          name: item.productName,
          qty: 0,
          revenue: 0,
        };
        map.set(item.productId, {
          name: item.productName,
          qty: prev.qty + item.quantity,
          revenue: prev.revenue + item.unitPrice * item.quantity,
        });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
      .slice(0, 5);
  }, [nonCancelledOrders]);

  // Low stock alerts (stock <= 5)
  const lowStockItems = useMemo(() => {
    const alerts: {
      productId: string;
      productName: string;
      sizeLabel: string;
      stock: number;
    }[] = [];
    for (const prod of products) {
      for (const v of prod.variants) {
        if (v.stock <= 5) {
          alerts.push({
            productId: prod.id,
            productName: prod.name,
            sizeLabel: v.sizeLabel,
            stock: v.stock,
          });
        }
      }
    }
    return alerts;
  }, [products]);

  const statusBreakdown = useMemo(() => {
    const keys: OrderStatus[] = [
      "new",
      "preparing",
      "shipped",
      "completed",
      "cancelled",
    ];
    return keys.map((key) => {
      const count = orders.filter((o) => o.status === key).length;
      const pct = orders.length > 0 ? Math.round((count / orders.length) * 100) : 0;
      return { key, label: ORDER_STATUS_LABELS[key], count, pct };
    });
  }, [orders]);

  const stats = [
    {
      label: "إجمالي العطور",
      numericValue: products.length,
      digits: 4,
      group: false,
      sub: `${products.filter((p) => p.published).length} منشور`,
      icon: Package,
      accent: "text-primary bg-primary/15",
    },
    {
      label: "الأقسام النشطة",
      numericValue: activeCategories,
      digits: 4,
      group: false,
      sub: `من أصل ${categories.length} قسم`,
      icon: Layers,
      accent: "text-info bg-info/15",
    },
    {
      label: "الطلبات الجديدة",
      numericValue: newOrders,
      digits: 4,
      group: false,
      sub: `إجمالي ${orders.length} طلب`,
      icon: ShoppingCart,
      accent: "text-warning bg-warning/15",
    },
    {
      label: "إجمالي المبيعات",
      isMoney: true,
      numericValue: Math.round(totalSales),
      digits: 7,
      group: true,
      sub: "باستثناء الطلبات الملغاة",
      icon: TrendingUp,
      accent: "text-success bg-success/15",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            مرحباً بك في لوحة التحكم
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            ملخص الأداء والمبيعات وحالة {config.storeName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {pendingReviews > 0 && (
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/reviews">
                <MessageSquare className="h-4 w-4 text-[#ECA43B]" />
                <span>
                  تقييمات بانتظار المراجعة (
                  <span className="finance-numbers">{pendingReviews}</span>)
                </span>
              </Link>
            </Button>
          )}
          <Button asChild>
            <Link href="/admin/products">
              <Plus className="h-4 w-4" />
              <span>إضافة عطر جديد</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="finance-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  {stat.label}
                </span>
                <div
                  className={`h-9 w-9 rounded-xl flex items-center justify-center ${stat.accent}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div>
                <OdometerNumber
                  value={stat.numericValue}
                  digits={stat.digits}
                  group={stat.group}
                  suffix={stat.isMoney ? config.currency : undefined}
                  className="text-2xl sm:text-[28px] font-bold text-foreground"
                />
                <p className="text-xs text-muted-foreground mt-1">{stat.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive Spring Revenue Stat Card (Week / Month / Year) */}
        <AdminRevenueStatCard className="lg:col-span-7" />

        {/* Order Status Breakdown */}
        <div className="lg:col-span-5 finance-card p-6 space-y-4">
          <h2 className="text-base font-bold text-foreground">
            توزيع حالات الطلبات
          </h2>
          <div className="space-y-3">
            {statusBreakdown.map((item) => (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{item.label}</span>
                  <span className="finance-numbers text-muted-foreground">
                    {item.count} ({item.pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-secondary overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Selling & Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 finance-card p-6 space-y-4">
          <h2 className="text-base font-bold text-foreground">
            أكثر العطور مبيعاً
          </h2>
          {topSelling.length === 0 ? (
            <div className="finance-card-soft p-6 text-center text-xs text-muted-foreground">
              ستظهر هنا أكثر العطور طلباً بمجرد تسجيل طلبات في المتجر.
            </div>
          ) : (
            <div className="space-y-2.5">
              {topSelling.map((item, idx) => (
                <div
                  key={idx}
                  className="finance-card-soft p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="finance-numbers h-7 w-7 rounded-lg bg-primary/15 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        الكمية المباعة:{" "}
                        <span className="finance-numbers font-semibold text-foreground">
                          {item.qty}
                        </span>
                      </p>
                    </div>
                  </div>
                  <MoneyDisplay
                    amount={item.revenue}
                    currency={config.currency}
                    className="text-sm font-bold text-foreground shrink-0"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 finance-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#ECA43B]" />
              <span>تنبيهات انخفاض المخزون</span>
            </h2>
            <Link
              href="/admin/products"
              className="text-xs text-primary hover:underline"
            >
              إدارة المخزون
            </Link>
          </div>
          {lowStockItems.length === 0 ? (
            <div className="finance-card-soft p-6 text-center text-xs text-muted-foreground">
              جميع المنتجات والأحجام متوفرة بمخزون جيد (أكثر من 5 قطع).
            </div>
          ) : (
            <div className="space-y-2.5">
              {lowStockItems.map((item, idx) => (
                <div
                  key={`${item.productId}_${idx}`}
                  className="finance-card-soft p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {item.productName}
                    </p>
                    <p className="finance-numbers text-xs text-muted-foreground">
                      {item.sizeLabel}
                    </p>
                  </div>
                  <Badge
                    variant={item.stock === 0 ? "destructive" : "warning"}
                    className="finance-numbers shrink-0"
                  >
                    {item.stock === 0 ? "نفد المخزون" : `متبقي ${item.stock}`}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="finance-card p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-foreground">إجراءات سريعة</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            إدارة الأقسام والمنتجات وتخصيص واجهة المتجر
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link
            href="/admin/categories"
            className="interactive-surface rounded-xl p-4 border border-border-subtle flex items-center justify-between gap-3 pressable"
          >
            <div className="space-y-1">
              <div className="text-sm font-bold text-foreground flex items-center gap-2">
                <Layers className="h-4 w-4 text-info" />
                <span>الأقسام العطرية</span>
              </div>
              <p className="text-xs text-muted-foreground">
                نظّم عطورك في أقسام واضحة للعملاء
              </p>
            </div>
            <ArrowLeft className="h-4 w-4 text-muted-foreground shrink-0" />
          </Link>

          <Link
            href="/admin/products"
            className="interactive-surface rounded-xl p-4 border border-border-subtle flex items-center justify-between gap-3 pressable"
          >
            <div className="space-y-1">
              <div className="text-sm font-bold text-foreground flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" />
                <span>إدارة العطور</span>
              </div>
              <p className="text-xs text-muted-foreground">
                حدّد الأحجام والأسعار والهرم العطري والصور
              </p>
            </div>
            <ArrowLeft className="h-4 w-4 text-muted-foreground shrink-0" />
          </Link>

          <Link
            href="/admin/customize"
            className="interactive-surface rounded-xl p-4 border border-border-subtle flex items-center justify-between gap-3 pressable"
          >
            <div className="space-y-1">
              <div className="text-sm font-bold text-foreground flex items-center gap-2">
                <Palette className="h-4 w-4 text-success" />
                <span>تخصيص الصفحة الرئيسية</span>
              </div>
              <p className="text-xs text-muted-foreground">
                عدّل العناوين، الصورة الرئيسية، الشريط الإعلاني والتواصل
              </p>
            </div>
            <ArrowLeft className="h-4 w-4 text-muted-foreground shrink-0" />
          </Link>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="finance-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">أحدث الطلبات</h2>
          <Link
            href="/admin/orders"
            className="text-xs text-primary hover:underline inline-flex items-center gap-1"
          >
            <span>عرض جميع الطلبات</span>
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="finance-card-soft p-8 text-center text-sm text-muted-foreground">
            لا توجد طلبات واردة بعد. عند إتمام أي عميل لطلب من المتجر سيظهر هنا فوراً.
          </div>
        ) : (
          <div className="space-y-2.5">
            {orders.slice(0, 5).map((order) => (
              <Link
                key={order.id}
                href="/admin/orders"
                className="finance-card-soft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-ring/50 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="finance-numbers text-sm font-bold text-foreground">
                      {order.orderNumber}
                    </span>
                    <Badge variant="outline">
                      {ORDER_STATUS_LABELS[order.status]}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {order.customer.fullName} • {order.customer.governorate} •{" "}
                    {formatDateArabic(order.createdAt)}
                  </p>
                </div>

                <MoneyDisplay
                  amount={order.total}
                  currency={config.currency}
                  className="text-base font-bold text-foreground"
                />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
