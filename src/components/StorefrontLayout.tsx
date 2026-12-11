import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Home,
  Moon,
  Sun,
  ShoppingBag,
  Store,
  Menu,
  Sparkles,
  Phone,
  Instagram,
  PackageSearch,
  Heart,
  Wand2,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { CartDrawer } from "@/components/CartDrawer";
import { TabPillNav } from "@/components/TabPillNav";
import { RizanChatbot } from "@/components/RizanChatbot";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { useStore } from "@/context/StoreContext";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

export function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const { config, cartCount, wishlist, setCartOpen, theme, toggleTheme } = useStore();
  const [location] = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "الرئيسية" },
    { href: "/shop", label: "المتجر" },
    { href: "/quiz", label: "اكتشف عطرك" },
    { href: "/track-order", label: "تتبع حالة طلبك" },
    { href: "/checkout", label: "إتمام الطلب" },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
      {/* Animated Announcement Bar */}
      {config.announcementActive && config.announcementText && (
        <div
          className="announcement-marquee bg-secondary/80 text-primary dark:bg-accent dark:text-accent-foreground border-b border-border py-2 text-xs sm:text-sm select-none"
          aria-label="شريط الإعلانات"
        >
          <div className="announcement-track">
            {[0, 1].map((groupIdx) => (
              <div
                key={groupIdx}
                dir="rtl"
                aria-hidden={groupIdx === 1}
                className="flex shrink-0 items-center"
              >
                {[0, 1, 2, 3].map((itemIdx) => (
                  <span
                    key={itemIdx}
                    className="inline-flex items-center gap-2.5 px-6 whitespace-nowrap"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#ECA43B]" />
                    <span>{config.announcementText}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Desktop & Mobile Top Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/" className="focus-ring rounded-xl min-w-0">
            <BrandLogo
              name={config.storeName}
              tagline={config.tagline}
              letter={config.logoLetter}
              logoImage={config.logoImage}
              accentColor={config.accentColor}
              size="inline"
            />
          </Link>

          {/* Desktop Navigation — Stretchy Spring Tab Pill */}
          <TabPillNav
            items={navLinks}
            activeHref={location}
            className="hidden lg:inline-flex"
          />

          {/* Actions */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10"
              onClick={toggleTheme}
              aria-label="تبديل الوضع الليلي والنهاري"
              title={theme === "dark" ? "الوضع النهاري" : "الوضع الليلي"}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>

            <Button
              asChild
              variant="ghost"
              size="icon"
              className="relative h-10 w-10"
              aria-label="المفضلة"
              title="المفضلة"
            >
              <Link href="/wishlist">
                <Heart className="h-4 w-4" />
                {wishlist.length > 0 && (
                  <span className="finance-numbers absolute top-0.5 left-0.5 h-4 min-w-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center">
                    {wishlist.length}
                  </span>
                )}
              </Link>
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="relative h-10 px-2.5 sm:px-3 gap-1.5 sm:gap-2"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">السلة</span>
              <span className="finance-numbers text-xs px-1.5 py-0.5 rounded-md bg-primary text-primary-foreground">
                {cartCount}
              </span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-border-subtle bg-surface mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <BrandLogo
                name={config.storeName}
                tagline={config.tagline}
                letter={config.logoLetter}
                logoImage={config.logoImage}
                accentColor={config.accentColor}
                size="inline"
              />
              <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
                {config.footerDescription}
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-foreground">روابط سريعة</h4>
              <div className="flex flex-col gap-2 text-sm text-muted-foreground">
                <Link href="/" className="hover:text-foreground transition-colors w-fit">
                  الرئيسية
                </Link>
                <Link href="/shop" className="hover:text-foreground transition-colors w-fit">
                  تصفح العطور
                </Link>
                <Link href="/quiz" className="hover:text-foreground transition-colors w-fit">
                  اكتشف عطرك المثالي
                </Link>
                <Link href="/wishlist" className="hover:text-foreground transition-colors w-fit">
                  المفضلة
                </Link>
                <Link href="/track-order" className="hover:text-foreground transition-colors w-fit">
                  تتبع حالة طلبك
                </Link>
                <Link href="/checkout" className="hover:text-foreground transition-colors w-fit">
                  سلة المشتريات وإتمام الطلب
                </Link>
              </div>
            </div>

            {(() => {
              const waHref = config.whatsappNumber
                ? buildWhatsAppUrl(
                    config.whatsappNumber,
                    `مرحباً متجر ${config.storeName}، أود الاستفسار عن العطور المتاحة.`
                  )
                : null;
              const phoneDigits = (
                config.phoneNumber ||
                config.whatsappNumber ||
                ""
              ).replace(/[^\d+]/g, "");
              const hasAnyContact = Boolean(
                waHref || phoneDigits || config.instagramUrl || config.tiktokUrl
              );
              if (!hasAnyContact) return null;

              return (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-foreground">
                    تواصل معنا
                  </h4>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="واتساب"
                        title="واتساب"
                        className="h-10 w-10 rounded-xl interactive-surface border border-border flex items-center justify-center text-primary hover:border-primary transition-colors pressable focus-ring"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-[18px] w-[18px]"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
                          <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
                        </svg>
                      </a>
                    )}

                    {phoneDigits && (
                      <a
                        href={`tel:${phoneDigits}`}
                        aria-label="هاتف"
                        title="اتصال هاتفي"
                        className="h-10 w-10 rounded-xl interactive-surface border border-border flex items-center justify-center text-primary hover:border-primary transition-colors pressable focus-ring"
                      >
                        <Phone className="h-[18px] w-[18px]" />
                      </a>
                    )}

                    {config.instagramUrl && (
                      <a
                        href={config.instagramUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="إنستغرام"
                        title="إنستغرام"
                        className="h-10 w-10 rounded-xl interactive-surface border border-border flex items-center justify-center text-primary hover:border-primary transition-colors pressable focus-ring"
                      >
                        <Instagram className="h-[18px] w-[18px]" />
                      </a>
                    )}

                    {config.tiktokUrl && (
                      <a
                        href={config.tiktokUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="تيك توك"
                        title="تيك توك"
                        className="h-10 w-10 rounded-xl interactive-surface border border-border flex items-center justify-center text-primary hover:border-primary transition-colors pressable focus-ring"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-[18px] w-[18px]"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                        </svg>
                      </a>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="mt-8 pt-6 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
            <p>{config.copyrightText}</p>
            <p className="finance-numbers">© {new Date().getFullYear()} {config.storeName}</p>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (< 1024px) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 app-mobile-nav px-2 pt-1.5">
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          <Link
            href="/"
            className={cn(
              "flex flex-col items-center justify-center gap-1 min-h-[44px] py-1.5 rounded-xl text-[11px] pressable",
              location === "/"
                ? "text-primary font-semibold"
                : "text-muted-foreground"
            )}
          >
            <Home className="h-5 w-5" />
            <span>الرئيسية</span>
          </Link>

          <Link
            href="/shop"
            className={cn(
              "flex flex-col items-center justify-center gap-1 min-h-[44px] py-1.5 rounded-xl text-[11px] pressable",
              location === "/shop"
                ? "text-primary font-semibold"
                : "text-muted-foreground"
            )}
          >
            <Store className="h-5 w-5" />
            <span>المتجر</span>
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex flex-col items-center justify-center gap-1 min-h-[44px] py-1.5 rounded-xl text-[11px] text-muted-foreground pressable cursor-pointer"
          >
            <span className="relative inline-flex">
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="finance-numbers absolute -top-1.5 -left-2 h-4 min-w-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </span>
            <span>السلة</span>
          </button>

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

      {/* Mobile More Sheet */}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="p-0">
          <SheetHeader>
            <SheetTitle>المزيد</SheetTitle>
            <SheetDescription>اختصارات سريعة وإعدادات العرض</SheetDescription>
          </SheetHeader>
          <div className="p-5 grid grid-cols-1 gap-2.5">
            <Link
              href="/quiz"
              onClick={() => setMoreOpen(false)}
              className="interactive-surface rounded-xl p-3.5 border border-border-subtle flex items-center justify-between"
            >
              <span className="text-sm font-medium">اكتشف عطرك المثالي</span>
              <Wand2 className="h-4 w-4 text-primary" />
            </Link>
            <Link
              href="/wishlist"
              onClick={() => setMoreOpen(false)}
              className="interactive-surface rounded-xl p-3.5 border border-border-subtle flex items-center justify-between"
            >
              <span className="text-sm font-medium">
                المفضلة (<span className="finance-numbers">{wishlist.length}</span>)
              </span>
              <Heart className="h-4 w-4 text-primary" />
            </Link>
            <Link
              href="/track-order"
              onClick={() => setMoreOpen(false)}
              className="interactive-surface rounded-xl p-3.5 border border-border-subtle flex items-center justify-between"
            >
              <span className="text-sm font-medium">تتبع حالة طلبك</span>
              <PackageSearch className="h-4 w-4 text-primary" />
            </Link>
            <Link
              href="/checkout"
              onClick={() => setMoreOpen(false)}
              className="interactive-surface rounded-xl p-3.5 border border-border-subtle flex items-center justify-between"
            >
              <span className="text-sm font-medium">إتمام الطلب</span>
              <ShoppingBag className="h-4 w-4 text-primary" />
            </Link>
            <button
              type="button"
              onClick={() => {
                toggleTheme();
                setMoreOpen(false);
              }}
              className="interactive-surface rounded-xl p-3.5 border border-border-subtle flex items-center justify-between cursor-pointer"
            >
              <span className="text-sm font-medium">
                {theme === "dark" ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي"}
              </span>
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-warning" />
              ) : (
                <Moon className="h-4 w-4 text-primary" />
              )}
            </button>
          </div>
        </SheetContent>
      </Sheet>

      <CartDrawer />
      <RizanChatbot />
    </div>
  );
}
