import { Suspense, lazy, useEffect, useState } from "react";
import { Link, Route, Switch, useLocation } from "wouter";
import { Toaster } from "sonner";
import { StoreProvider, useStore } from "@/context/StoreContext";
import { checkIsCurrentUserAdmin, supabase } from "@/lib/supabase";
import { storeRepository } from "@/services/storeRepository";
import { StorefrontLayout } from "@/components/StorefrontLayout";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AdminPageSkeleton } from "@/components/LoadingSkeletons";
import { HomePage } from "@/pages/HomePage";
import { ShopPage } from "@/pages/ShopPage";
import { ProductDetailsPage } from "@/pages/ProductDetailsPage";
import { CheckoutPage } from "@/pages/CheckoutPage";
import { TrackOrderPage } from "@/pages/TrackOrderPage";
import { PerfumeQuizPage } from "@/pages/PerfumeQuizPage";
import { WishlistPage } from "@/pages/WishlistPage";
import { Button } from "@/components/ui/button";

// Lazy-load the entire Admin bundle so storefront visitors never download it
const AdminLayout = lazy(() =>
  import("@/components/admin/AdminLayout").then((m) => ({
    default: m.AdminLayout,
  }))
);
const AdminPinGate = lazy(() =>
  import("@/components/admin/AdminPinGate").then((m) => ({
    default: m.AdminPinGate,
  }))
);
const AdminDashboardPage = lazy(() =>
  import("@/pages/admin/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminCustomizePage = lazy(() =>
  import("@/pages/admin/AdminCustomizePage").then((m) => ({
    default: m.AdminCustomizePage,
  }))
);
const AdminCategoriesPage = lazy(() =>
  import("@/pages/admin/AdminCategoriesPage").then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminProductsPage = lazy(() =>
  import("@/pages/admin/AdminProductsPage").then((m) => ({
    default: m.AdminProductsPage,
  }))
);
const AdminOrdersPage = lazy(() =>
  import("@/pages/admin/AdminOrdersPage").then((m) => ({
    default: m.AdminOrdersPage,
  }))
);
const AdminTrackOrderPage = lazy(() =>
  import("@/pages/admin/AdminTrackOrderPage").then((m) => ({
    default: m.AdminTrackOrderPage,
  }))
);
const AdminCouponsPage = lazy(() =>
  import("@/pages/admin/AdminCouponsPage").then((m) => ({
    default: m.AdminCouponsPage,
  }))
);
const AdminReviewsPage = lazy(() =>
  import("@/pages/admin/AdminReviewsPage").then((m) => ({
    default: m.AdminReviewsPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import("@/pages/admin/AdminSettingsPage").then((m) => ({
    default: m.AdminSettingsPage,
  }))
);

function AdminShell() {
  const [checking, setChecking] = useState(true);
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    let active = true;

    const verify = async () => {
      try {
        const isAdmin = await checkIsCurrentUserAdmin();
        if (!active) return;
        setUnlocked(isAdmin);
        if (isAdmin) {
          void storeRepository.refreshFromDatabase().catch(() => {});
        }
      } finally {
        if (active) setChecking(false);
      }
    };

    void verify();

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void verify();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleUnlock = () => {
    setUnlocked(true);
    void storeRepository.refreshFromDatabase().catch(() => {});
  };

  const handleLock = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUnlocked(false);
  };

  if (checking) {
    return <AdminPageSkeleton />;
  }

  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      {!unlocked ? (
        <AdminPinGate onUnlock={handleUnlock} />
      ) : (
        <AdminLayout onLock={handleLock}>
          <Suspense fallback={<AdminPageSkeleton />}>
            <Switch>
              <Route path="/admin" component={AdminDashboardPage} />
              <Route path="/admin/customize" component={AdminCustomizePage} />
              <Route path="/admin/categories" component={AdminCategoriesPage} />
              <Route path="/admin/products" component={AdminProductsPage} />
              <Route path="/admin/orders" component={AdminOrdersPage} />
              <Route path="/admin/track-order" component={AdminTrackOrderPage} />
              <Route path="/admin/coupons" component={AdminCouponsPage} />
              <Route path="/admin/reviews" component={AdminReviewsPage} />
              <Route path="/admin/settings" component={AdminSettingsPage} />
              <Route component={AdminDashboardPage} />
            </Switch>
          </Suspense>
        </AdminLayout>
      )}
    </Suspense>
  );
}

const ROUTE_TITLES: Record<string, string> = {
  "/shop": "المتجر وتصفح العطور",
  "/checkout": "سلة المشتريات وإتمام الطلب",
  "/track-order": "تتبع حالة طلبك",
  "/quiz": "اكتشف عطرك المثالي",
  "/wishlist": "المفضلة",
};

function RouteTitleSync() {
  const [location] = useLocation();
  const { config, products } = useStore();

  useEffect(() => {
    const brand = config.storeName || "ريزان";
    if (location === "/") {
      document.title = config.tagline ? `${brand} — ${config.tagline}` : brand;
      return;
    }
    if (location.startsWith("/admin")) {
      document.title = `لوحة التحكم — ${brand}`;
      return;
    }
    if (location.startsWith("/product/")) {
      const id = decodeURIComponent(location.replace("/product/", ""));
      const prod = products.find((p) => p.id === id);
      document.title = prod ? `${prod.name} — ${brand}` : `تفاصيل العطر — ${brand}`;
      return;
    }
    const pageTitle = ROUTE_TITLES[location];
    document.title = pageTitle ? `${pageTitle} — ${brand}` : `${brand} — ${config.tagline}`;
  }, [location, config.storeName, config.tagline, products]);

  return null;
}

function AppRouter() {
  const [location] = useLocation();
  const isAdmin = location === "/admin" || location.startsWith("/admin/");

  if (isAdmin) {
    return (
      <>
        <RouteTitleSync />
        <AdminShell />
      </>
    );
  }

  return (
    <>
      <RouteTitleSync />
      <StorefrontLayout>
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/shop" component={ShopPage} />
          <Route path="/product/:id" component={ProductDetailsPage} />
          <Route path="/checkout" component={CheckoutPage} />
          <Route path="/track-order" component={TrackOrderPage} />
          <Route path="/quiz" component={PerfumeQuizPage} />
          <Route path="/wishlist" component={WishlistPage} />
          <Route>
            <div className="max-w-xl mx-auto px-4 py-16">
              <div className="finance-card p-10 text-center space-y-4">
                <h1 className="text-xl font-bold text-foreground">
                  الصفحة غير موجودة
                </h1>
                <p className="text-sm text-muted-foreground">
                  الرابط الذي تحاول الوصول إليه غير متاح.
                </p>
                <Button asChild>
                  <Link href="/">العودة إلى الرئيسية</Link>
                </Button>
              </div>
            </div>
          </Route>
        </Switch>
      </StorefrontLayout>
    </>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppRouter />
        <Toaster
          position="bottom-left"
          dir="rtl"
          toastOptions={{
            style: {
              fontFamily: '"Norsal", "IBM Plex Sans Arabic", sans-serif',
              background: "var(--popover)",
              color: "var(--popover-foreground)",
              border: "1px solid var(--border)",
            },
          }}
        />
      </StoreProvider>
    </ErrorBoundary>
  );
}

export default App;
