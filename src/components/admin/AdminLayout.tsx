import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingCart,
  PackageSearch,
  Tag,
  MessageSquare,
  Palette,
  Settings,
  ExternalLink,
  Moon,
  Sun,
  Lock,
  Menu,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { useStore } from "@/context/StoreContext";
import { cn } from "@/lib/utils";

interface AdminLayoutProps {
  children: React.ReactNode;
  onLock: () => void;
}

const OVERVIEW_NAV = [
  { href: "/admin", label: "نظرة عامة", icon: LayoutDashboard },
  { href: "/admin/orders", label: "الطلبات", icon: ShoppingCart },
  { href: "/admin/track-order", label: "تتبع حالة الطلب", icon: PackageSearch },
];

const MANAGE_NAV = [
  { href: "/admin/products", label: "العطور والمنتجات", icon: Package },
  { href: "/admin/categories", label: "الأقسام العطرية", icon: Layers },
  { href: "/admin/coupons", label: "أكواد الخصم", icon: Tag },
  { href: "/admin/reviews", label: "تقييمات العملاء", icon: MessageSquare },
  { href: "/admin/customize", label: "تخصيص الموقع", icon: Palette },
  { href: "/admin/settings", label: "الإعدادات والنسخ", icon: Settings },
];

export function AdminLayout({ children, onLock }: AdminLayoutProps) {
  const { config, orders, reviews, theme, toggleTheme } = useStore();
  const [location] = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  const newOrdersCount = orders.filter((o) => o.status === "new").length;
  const pendingReviewsCount = reviews.filter((r) => !r.approved).length;

  const isRouteActive = (href: string) => {
    if (href === "/admin") return location === "/admin" || location === "/admin/";
    return location.startsWith(href);
  };

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
      {/* Desktop Fixed Right Sidebar (258px) */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:right-0 app-sidebar z-30">
        <div className="p-5 border-b border-border-subtle">
          <Link href="/admin" className="focus-ring rounded-xl block">
            <BrandLogo
              name={config.storeName}
              tagline="لوحة الإدارة"
              letter={config.logoLetter}
              logoImage={config.logoImage}
              accentColor={config.accentColor}
              size="inline"
            />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-6">
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold text-muted-foreground mb-2">
              نظرة عامة
            </p>
            {OVERVIEW_NAV.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium pressable focus-ring transition-colors",
                    active
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.href === "/admin/orders" && newOrdersCount > 0 && (
                    <span className="finance-numbers text-[11px] px-1.5 py-0.5 rounded-md bg-primary text-primary-foreground">
                      {newOrdersCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold text-muted-foreground mb-2">
              إدارة المتجر
            </p>
            {MANAGE_NAV.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium pressable focus-ring transition-colors",
                    active
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.href === "/admin/reviews" && pendingReviewsCount > 0 && (
                    <span className="finance-numbers text-[11px] px-1.5 py-0.5 rounded-md bg-primary text-primary-foreground">
                      {pendingReviewsCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="p-3.5 border-t border-border-subtle space-y-2">
          <Button asChild variant="outline" size="sm" className="w-full justify-between">
            <Link href="/">
              <span>معاينة المتجر</span>
              <ExternalLink className="h-3.5 w-3.5 rtl-icon" />
            </Link>
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost" size="sm" onClick={toggleTheme}>
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  <span>نهاري</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  <span>ليلي</span>
                </>
              )}
            </Button>
            <Button variant="ghost" size="sm" onClick={onLock}>
              <Lock className="h-3.5 w-3.5" />
              <span>قفل</span>
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content Area (offset by 258px on desktop RTL) */}
      <div className="flex-1 lg:pr-[258px] min-w-0 flex flex-col">
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 bg-surface-elevated/90 backdrop-blur-md border-b border-border-subtle px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <Link href="/admin" className="min-w-0">
            <BrandLogo
              name={config.storeName}
              letter={config.logoLetter}
              logoImage={config.logoImage}
              accentColor={config.accentColor}
              size="compact"
            />
          </Link>
          <div className="flex items-center gap-1.5">
            <Button asChild variant="outline" size="sm">
              <Link href="/">المتجر</Link>
            </Button>
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="تبديل المظهر">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto overflow-x-hidden">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav (< 1024px) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 app-mobile-nav px-2 pt-1.5">
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
          {[
            { href: "/admin", label: "الرئيسية", icon: LayoutDashboard },
            { href: "/admin/products", label: "العطور", icon: Package },
            { href: "/admin/categories", label: "الأقسام", icon: Layers },
            { href: "/admin/orders", label: "الطلبات", icon: ShoppingCart },
          ].map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 min-h-[44px] py-1.5 rounded-xl text-[11px] pressable",
                  active ? "text-primary font-semibold" : "text-muted-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center justify-center gap-1 min-h-[44px] py-1.5 rounded-xl text-[11px] text-muted-foreground pressable cursor-pointer"
          >
            <Menu className="h-5 w-5" />
            <span>المزيد</span>
          </button>
        </div>
      </nav>

      {/* MobileMoreSheet for Admin */}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="p-0">
          <SheetHeader>
            <SheetTitle>المزيد من أدوات الإدارة</SheetTitle>
            <SheetDescription>تخصيص الموقع والإعدادات والأمان</SheetDescription>
          </SheetHeader>
          <div className="p-5 space-y-2.5">
            <Link
              href="/admin/track-order"
              onClick={() => setMoreOpen(false)}
              className="interactive-surface rounded-xl p-3.5 border border-border-subtle flex items-center justify-between"
            >
              <span className="text-sm font-medium">تتبع حالة الطلب</span>
              <PackageSearch className="h-4 w-4 text-primary" />
            </Link>
            <Link
              href="/admin/coupons"
              onClick={() => setMoreOpen(false)}
              className="interactive-surface rounded-xl p-3.5 border border-border-subtle flex items-center justify-between"
            >
              <span className="text-sm font-medium">أكواد الخصم</span>
              <Tag className="h-4 w-4 text-primary" />
            </Link>
            <Link
              href="/admin/reviews"
              onClick={() => setMoreOpen(false)}
              className="interactive-surface rounded-xl p-3.5 border border-border-subtle flex items-center justify-between"
            >
              <span className="text-sm font-medium">
                تقييمات العملاء
                {pendingReviewsCount > 0 ? ` (${pendingReviewsCount})` : ""}
              </span>
              <MessageSquare className="h-4 w-4 text-primary" />
            </Link>
            <Link
              href="/admin/customize"
              onClick={() => setMoreOpen(false)}
              className="interactive-surface rounded-xl p-3.5 border border-border-subtle flex items-center justify-between"
            >
              <span className="text-sm font-medium">تخصيص الموقع والهوية</span>
              <Palette className="h-4 w-4 text-primary" />
            </Link>
            <Link
              href="/admin/settings"
              onClick={() => setMoreOpen(false)}
              className="interactive-surface rounded-xl p-3.5 border border-border-subtle flex items-center justify-between"
            >
              <span className="text-sm font-medium">الإعدادات والنسخ الاحتياطي</span>
              <Settings className="h-4 w-4 text-primary" />
            </Link>
            <Link
              href="/"
              onClick={() => setMoreOpen(false)}
              className="interactive-surface rounded-xl p-3.5 border border-border-subtle flex items-center justify-between"
            >
              <span className="text-sm font-medium">معاينة واجهة المتجر</span>
              <ExternalLink className="h-4 w-4 text-primary rtl-icon" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onLock();
              }}
              className="w-full interactive-surface rounded-xl p-3.5 border border-border-subtle flex items-center justify-between text-destructive cursor-pointer"
            >
              <span className="text-sm font-medium">قفل لوحة التحكم</span>
              <Lock className="h-4 w-4" />
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
