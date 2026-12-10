import React, { useEffect, useState } from "react";
import {
  Save,
  Download,
  Upload,
  Shield,
  Truck,
  RotateCcw,
  Cloud,
  RefreshCw,
  Bot,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStore } from "@/context/StoreContext";
import { isSupabaseConfigured } from "@/lib/supabase";

export function AdminSettingsPage() {
  const {
    config,
    updateConfig,
    exportBackup,
    importBackup,
    resetStore,
    refreshFromDatabase,
  } = useStore();

  const [currency, setCurrency] = useState(config.currency);
  const [flatShippingRate, setFlatShippingRate] = useState(
    String(config.flatShippingRate)
  );
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(
    String(config.freeShippingThreshold)
  );
  const [giftWrapFee, setGiftWrapFee] = useState(
    String(config.giftWrapFee ?? 50)
  );
  const [syncBusy, setSyncBusy] = useState(false);

  useEffect(() => {
    setCurrency(config.currency);
    setFlatShippingRate(String(config.flatShippingRate));
    setFreeShippingThreshold(String(config.freeShippingThreshold));
    setGiftWrapFee(String(config.giftWrapFee ?? 50));
  }, [config]);

  const handleSaveShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateConfig({
        currency: currency.trim() || "ج.م",
        flatShippingRate: Math.max(0, Number(flatShippingRate) || 0),
        freeShippingThreshold: Math.max(0, Number(freeShippingThreshold) || 0),
        giftWrapFee: Math.max(0, Number(giftWrapFee) || 0),
      });
      toast.success("تم حفظ إعدادات العملة والشحن وتغليف الهدايا");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر حفظ الإعدادات");
    }
  };

  const handleRefreshDb = async () => {
    setSyncBusy(true);
    try {
      const ok = await refreshFromDatabase();
      if (ok) {
        toast.success("تمت مزامنة أحدث البيانات من قاعدة البيانات بنجاح");
      } else {
        toast.info("لم يتم ربط Supabase في متغيرات البيئة بعد");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "فشل تحديث البيانات");
    } finally {
      setSyncBusy(false);
    }
  };

  const handleExport = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `perfume-store-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تنزيل النسخة الاحتياطية (JSON)");
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBackup(text);
      toast.success("تم استيراد بيانات المتجر بنجاح");
    } catch {
      toast.error("ملف النسخة الاحتياطية غير صالح أو تالف");
    } finally {
      e.target.value = "";
    }
  };

  const handleReset = async () => {
    if (
      !window.confirm(
        "سيؤدي هذا إلى مسح البيانات المحلية وإعادة الإعدادات للوضع الفارغ الافتراضي. هل تريد المتابعة؟"
      )
    ) {
      return;
    }
    await resetStore();
    toast.success("تمت إعادة تعيين المتجر إلى الحالة الفارغة");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          الإعدادات والنسخ الاحتياطي
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          ضبط العملة والشحن وتغليف الهدايا ومراجعة حالة قاعدة البيانات والأمان
        </p>
      </div>

      {/* Currency, Shipping & Gift Wrap */}
      <form
        onSubmit={handleSaveShipping}
        className="finance-card p-6 space-y-5"
      >
        <div className="flex items-center gap-2 pb-3 border-b border-border-subtle">
          <Truck className="h-5 w-5 text-primary" />
          <h2 className="text-base font-bold text-foreground">
            العملة والشحن وتغليف الهدايا
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label htmlFor="currency">رمز العملة</Label>
            <Input
              id="currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              placeholder="ج.م"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="flatShipping">تكلفة الشحن الثابتة</Label>
            <Input
              id="flatShipping"
              type="number"
              min={0}
              value={flatShippingRate}
              onChange={(e) => setFlatShippingRate(e.target.value)}
              className="finance-numbers"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="freeShipping">حد الشحن المجاني (0 لتعطيله)</Label>
            <Input
              id="freeShipping"
              type="number"
              min={0}
              value={freeShippingThreshold}
              onChange={(e) => setFreeShippingThreshold(e.target.value)}
              className="finance-numbers"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="giftWrapFee">رسوم تغليف الهدية</Label>
            <Input
              id="giftWrapFee"
              type="number"
              min={0}
              value={giftWrapFee}
              onChange={(e) => setGiftWrapFee(e.target.value)}
              className="finance-numbers"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit">
            <Save className="h-4 w-4" />
            <span>حفظ الإعدادات</span>
          </Button>
        </div>
      </form>

      {/* Supabase Normalized Database & Auth Status */}
      <div className="finance-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-2">
            <Cloud className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-base font-bold text-foreground">
                قاعدة البيانات والمصادقة (Supabase)
              </h2>
              <p className="text-xs text-muted-foreground">
                تُدار مفاتيح الاتصال بشكل آمن عبر متغيرات البيئة (
                <code className="finance-numbers">VITE_SUPABASE_URL</code> و{" "}
                <code className="finance-numbers">VITE_SUPABASE_ANON_KEY</code>)
              </p>
            </div>
          </div>

          {isSupabaseConfigured ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success bg-success/15 px-3 py-1 rounded-full">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>متصل بـ Supabase</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warning bg-warning/15 px-3 py-1 rounded-full">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>وضع التخزين المحلي</span>
            </span>
          )}
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          تستخدم قاعدة البيانات جداول معيارية مع سياسات أمان RLS صارمة ودالة{" "}
          <code className="finance-numbers">place_order</code> الذرّية للتحقق من المخزون والأسعار على الخادم. راجع{" "}
          <code className="finance-numbers">supabase/schema.sql</code>.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={!isSupabaseConfigured || syncBusy}
            onClick={handleRefreshDb}
          >
            <RefreshCw className={`h-4 w-4 ${syncBusy ? "animate-spin" : ""}`} />
            <span>تحديث البيانات من قاعدة البيانات</span>
          </Button>
        </div>
      </div>

      {/* AI Chatbot Serverless Proxy Info */}
      <div className="finance-card p-6 space-y-3">
        <div className="flex items-center gap-2 pb-3 border-b border-border-subtle">
          <Bot className="h-5 w-5 text-primary" />
          <div>
            <h2 className="text-base font-bold text-foreground">
              إعدادات الشات بوت الذكي (Serverless Proxy)
            </h2>
            <p className="text-xs text-muted-foreground">
              لحماية مفاتيحك السرية، يعمل الشات بوت عبر نقطة الخادم الآمنة{" "}
              <code className="finance-numbers">/api/chat</code> بدلاً من تخزين مفتاح API في المتصفح.
            </p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          اضبط متغيرات البيئة على الخادم (<code className="finance-numbers">AI_API_KEY</code>،{" "}
          <code className="finance-numbers">AI_BASE_URL</code>،{" "}
          <code className="finance-numbers">AI_MODEL</code>) في ملف{" "}
          <code className="finance-numbers">.env.local</code> محلياً أو في إعدادات البيئة على Vercel.
        </p>
      </div>

      {/* Admin Security Note */}
      <div className="finance-card p-6 space-y-3">
        <div className="flex items-center gap-2 pb-3 border-b border-border-subtle">
          <Shield className="h-5 w-5 text-primary" />
          <h2 className="text-base font-bold text-foreground">
            حماية لوحة التحكم (Supabase Auth)
          </h2>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          يتم التحقق من صلاحية الدخول عبر حسابات المديرين المسجّلة في{" "}
          <code className="finance-numbers">Supabase Auth</code> وجدول{" "}
          <code className="finance-numbers">public.admin_users</code>. لتغيير كلمة المرور أو إضافة مدير جديد، استخدم لوحة Supabase Authentication مباشرة.
        </p>
      </div>

      {/* Backup & Restore */}
      <div className="finance-card p-6 space-y-5">
        <div className="pb-3 border-b border-border-subtle">
          <h2 className="text-base font-bold text-foreground">
            النسخ الاحتياطي واستعادة البيانات (JSON)
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            احتفظ بنسخة كاملة من تخصيصات الموقع والأقسام والمنتجات والطلبات أو استعدها في أي وقت
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={handleExport}>
            <Download className="h-4 w-4" />
            <span>تصدير بيانات المتجر (JSON)</span>
          </Button>

          <label className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-lg border border-border bg-surface-subtle hover:bg-secondary text-sm font-medium cursor-pointer pressable">
            <Upload className="h-4 w-4" />
            <span>استيراد نسخة احتياطية</span>
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImport}
            />
          </label>

          <Button type="button" variant="destructive" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            <span>إعادة تعيين المتجر</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
