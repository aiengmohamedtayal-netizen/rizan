import React, { useState } from "react";
import { Link } from "wouter";
import { Mail, Lock, ArrowRight, ShieldCheck, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStore } from "@/context/StoreContext";
import {
  checkIsCurrentUserAdmin,
  isSupabaseConfigured,
  supabase,
} from "@/lib/supabase";

interface AdminPinGateProps {
  onUnlock: () => void;
}

export function AdminPinGate({ onUnlock }: AdminPinGateProps) {
  const { config } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !isSupabaseConfigured) {
      setError("يرجى ضبط متغيرات Supabase في ملف البيئة أولاً.");
      return;
    }
    if (!email.trim() || !password) {
      setError("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError("بيانات الدخول غير صحيحة. تأكد من البريد الإلكتروني وكلمة المرور.");
        toast.error("فشل تسجيل الدخول");
        return;
      }

      const isAdmin = await checkIsCurrentUserAdmin();
      if (!isAdmin) {
        await supabase.auth.signOut();
        setError("هذا الحساب غير مصرح له بالدخول إلى لوحة التحكم.");
        toast.error("حساب غير مصرح له");
        return;
      }

      toast.success("تم تسجيل الدخول إلى لوحة التحكم بنجاح");
      onUnlock();
    } catch {
      setError("تعذر الاتصال بخادم المصادقة. حاول مرة أخرى.");
      toast.error("تعذر الاتصال بخادم المصادقة");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex items-center justify-center p-4">
      <div className="w-full max-w-md finance-card p-7 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <BrandLogo
            name={config.storeName}
            tagline="لوحة تحكم المتجر"
            letter={config.logoLetter}
            logoImage={config.logoImage}
            accentColor={config.accentColor}
            size="stacked"
          />
          <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
            سجّل الدخول بحساب المدير المصرح له عبر Supabase Auth لإدارة المنتجات والأقسام والطلبات.
          </p>
        </div>

        {!isSupabaseConfigured ? (
          <div className="finance-card-soft p-4 border border-warning/40 space-y-2 text-right">
            <div className="flex items-center gap-2 text-warning font-bold text-xs">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>إعدادات قاعدة البيانات والمصادقة غير مكتملة</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              للدخول الآمن إلى لوحة التحكم، أضف{" "}
              <code className="finance-numbers">VITE_SUPABASE_URL</code> و{" "}
              <code className="finance-numbers">VITE_SUPABASE_ANON_KEY</code> في{" "}
              <code className="finance-numbers">.env.local</code> ثم نفّذ ملف{" "}
              <code className="finance-numbers">supabase/schema.sql</code> وأضف حساب المدير في{" "}
              <code className="finance-numbers">public.admin_users</code>.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="admin-email-input"
                className="text-xs font-medium text-muted-foreground flex items-center gap-1.5"
              >
                <Mail className="h-3.5 w-3.5 text-primary" />
                <span>البريد الإلكتروني للمدير</span>
              </label>
              <Input
                id="admin-email-input"
                type="email"
                autoComplete="email"
                autoFocus
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                placeholder="admin@rizan.com"
                className="finance-numbers text-right h-11"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="admin-password-input"
                className="text-xs font-medium text-muted-foreground flex items-center gap-1.5"
              >
                <Lock className="h-3.5 w-3.5 text-primary" />
                <span>كلمة المرور</span>
              </label>
              <Input
                id="admin-password-input"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError("");
                }}
                placeholder="••••••••"
                className="h-11"
              />
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              <ShieldCheck className="h-4 w-4" />
              <span>{loading ? "جاري التحقق..." : "تسجيل الدخول"}</span>
            </Button>
          </form>
        )}

        <div className="pt-4 border-t border-border-subtle text-center">
          <Link
            href="/"
            className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>العودة إلى واجهة المتجر</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
