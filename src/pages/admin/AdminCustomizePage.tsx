import React, { useEffect, useState } from "react";
import { Save, Upload, Trash2, Sparkles, Sun, Moon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BrandLogo } from "@/components/BrandLogo";
import { useStore } from "@/context/StoreContext";
import { uploadStoreImage } from "@/lib/imageUpload";
import type { StoreConfig } from "@/types/store";

export function AdminCustomizePage() {
  const { config, updateConfig } = useStore();
  const [form, setForm] = useState<StoreConfig>(config);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(config);
  }, [config]);

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    try {
      await updateConfig(form);
      toast.success("تم حفظ تخصيصات الموقع وتحديث الواجهة فوراً");
    } catch {
      toast.error("حدث خطأ أثناء حفظ التخصيصات");
    } finally {
      setSaving(false);
    }
  };

  const handleLogoFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cdnUrl = await uploadStoreImage(file, "brand", {
        maxDimension: 512,
        quality: 0.88,
        preserveAlpha: true,
      });
      setForm((prev) => ({ ...prev, logoImage: cdnUrl }));
      toast.success("تم ضغط الشعار ورفعه — اضغط حفظ لتثبيت التغيير");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر رفع الشعار");
    } finally {
      e.target.value = "";
    }
  };

  const handleHeroFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cdnUrl = await uploadStoreImage(file, "hero", {
        maxDimension: 1200,
        quality: 0.82,
      });
      setForm((prev) => ({ ...prev, heroImage: cdnUrl }));
      toast.success("تم ضغط صورة الواجهة ورفعها — اضغط حفظ لتثبيت التغيير");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر رفع صورة الواجهة");
    } finally {
      e.target.value = "";
    }
  };

  const updateHighlight = (
    idx: number,
    field: "title" | "description",
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      storyHighlights: prev.storyHighlights.map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      ),
    }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            تخصيص الموقع والهوية
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            تحكم بالكامل في نصوص وصور وأقسام واجهة المتجر بشكل مباشر
          </p>
        </div>
        <Button type="submit" disabled={saving}>
          <Save className="h-4 w-4" />
          <span>{saving ? "جاري الحفظ..." : "حفظ التغييرات"}</span>
        </Button>
      </div>

      <Tabs defaultValue="identity" dir="rtl">
        <TabsList className="w-full justify-start overflow-x-auto flex-wrap h-auto gap-1 p-1.5">
          <TabsTrigger value="identity">الهوية والمظهر</TabsTrigger>
          <TabsTrigger value="hero">القسم الرئيسي (Hero)</TabsTrigger>
          <TabsTrigger value="story">قصة الدار والمزايا</TabsTrigger>
          <TabsTrigger value="footer">الفوتر وروابط التواصل</TabsTrigger>
        </TabsList>

        {/* Identity & Theme */}
        <TabsContent value="identity" className="space-y-5">
          <div className="finance-card p-6 space-y-5">
            <div className="finance-card-soft p-4 flex items-center justify-between gap-4">
              <BrandLogo
                name={form.storeName || "ريزان"}
                tagline={form.tagline}
                letter={form.logoLetter}
                logoImage={form.logoImage}
                accentColor={form.accentColor}
                size="inline"
              />
              <span className="text-xs text-muted-foreground">معاينة حية للشعار</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="storeName">اسم المتجر</Label>
                <Input
                  id="storeName"
                  value={form.storeName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, storeName: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tagline">الشعار اللفظي (Tagline)</Label>
                <Input
                  id="tagline"
                  value={form.tagline}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, tagline: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>صورة الشعار (Logo)</Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={form.logoImage}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, logoImage: e.target.value }))
                  }
                  placeholder="/images/rizan-logo.jpeg أو رابط صورة"
                  className="finance-numbers text-right"
                />
                <label className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-lg border border-border bg-surface-subtle hover:bg-secondary text-sm font-medium cursor-pointer shrink-0 pressable">
                  <Upload className="h-4 w-4" />
                  <span>رفع شعار</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoFileUpload}
                  />
                </label>
                {form.logoImage && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    onClick={() => setForm((p) => ({ ...p, logoImage: "" }))}
                    title="إزالة صورة الشعار"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="logoLetter">حرف الشعار الاحتياطي</Label>
                <Input
                  id="logoLetter"
                  maxLength={2}
                  value={form.logoLetter}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, logoLetter: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="accentColor">لون تمييز الشعار</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="accentColor"
                    type="color"
                    value={form.accentColor}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, accentColor: e.target.value }))
                    }
                    className="h-10 w-14 rounded-lg border border-border bg-surface-subtle cursor-pointer p-1"
                  />
                  <Input
                    value={form.accentColor}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, accentColor: e.target.value }))
                    }
                    className="finance-numbers"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-border-subtle space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label className="text-sm font-semibold">الشريط الإعلاني العلوي</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    إظهار أو إخفاء شريط الإعلانات أعلى صفحات المتجر
                  </p>
                </div>
                <Switch
                  checked={form.announcementActive}
                  onCheckedChange={(checked) =>
                    setForm((p) => ({ ...p, announcementActive: checked }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="announcementText">نص الشريط الإعلاني</Label>
                <Input
                  id="announcementText"
                  value={form.announcementText}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, announcementText: e.target.value }))
                  }
                  placeholder="مثال: شحن مجاني للطلبات فوق 1500 ج.م"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-border-subtle space-y-3">
              <Label className="text-sm font-semibold">المظهر الافتراضي للمتجر</Label>
              <div className="grid grid-cols-2 gap-3 max-w-md">
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, defaultTheme: "dark" }))
                  }
                  className={`p-3.5 rounded-xl border flex items-center justify-center gap-2 text-sm font-medium pressable cursor-pointer ${
                    form.defaultTheme === "dark"
                      ? "border-primary bg-accent text-accent-foreground"
                      : "border-border bg-surface-subtle text-muted-foreground"
                  }`}
                >
                  <Moon className="h-4 w-4" />
                  <span>الوضع الداكن (فحمي)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, defaultTheme: "light" }))
                  }
                  className={`p-3.5 rounded-xl border flex items-center justify-center gap-2 text-sm font-medium pressable cursor-pointer ${
                    form.defaultTheme === "light"
                      ? "border-primary bg-accent text-accent-foreground"
                      : "border-border bg-surface-subtle text-muted-foreground"
                  }`}
                >
                  <Sun className="h-4 w-4" />
                  <span>الوضع الفاتح (دافئ)</span>
                </button>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Hero Section */}
        <TabsContent value="hero" className="space-y-5">
          <div className="finance-card p-6 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="heroTitle">العنوان الرئيسي (Hero Headline)</Label>
              <Input
                id="heroTitle"
                value={form.heroTitle}
                onChange={(e) =>
                  setForm((p) => ({ ...p, heroTitle: e.target.value }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="heroSubtitle">النص الفرعي</Label>
              <Textarea
                id="heroSubtitle"
                value={form.heroSubtitle}
                onChange={(e) =>
                  setForm((p) => ({ ...p, heroSubtitle: e.target.value }))
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="heroPrimaryCta">نص الزر الأساسي</Label>
                <Input
                  id="heroPrimaryCta"
                  value={form.heroPrimaryCta}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, heroPrimaryCta: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="heroSecondaryCta">نص الزر الثانوي</Label>
                <Input
                  id="heroSecondaryCta"
                  value={form.heroSecondaryCta}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, heroSecondaryCta: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-border-subtle">
              <Label>صورة الواجهة الرئيسية (رابط أو رفع من الجهاز)</Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={form.heroImage}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, heroImage: e.target.value }))
                  }
                  placeholder="https://... أو ارفع صورة من جهازك"
                  className="finance-numbers text-right"
                />
                <label className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-lg border border-border bg-surface-subtle hover:bg-secondary text-sm font-medium cursor-pointer shrink-0 pressable">
                  <Upload className="h-4 w-4" />
                  <span>رفع صورة</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleHeroFileUpload}
                  />
                </label>
                {form.heroImage && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    onClick={() => setForm((p) => ({ ...p, heroImage: "" }))}
                    title="إزالة الصورة"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>

              {form.heroImage && (
                <div className="rounded-xl overflow-hidden border border-border max-w-sm aspect-[4/3] bg-surface-subtle">
                  <img
                    src={form.heroImage}
                    alt="معاينة صورة الواجهة"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Brand Story */}
        <TabsContent value="story" className="space-y-5">
          <div className="finance-card p-6 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="storyTitle">عنوان قسم قصة الدار</Label>
              <Input
                id="storyTitle"
                value={form.storyTitle}
                onChange={(e) =>
                  setForm((p) => ({ ...p, storyTitle: e.target.value }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="storyParagraph1">الفقرة الأولى</Label>
              <Textarea
                id="storyParagraph1"
                value={form.storyParagraph1}
                onChange={(e) =>
                  setForm((p) => ({ ...p, storyParagraph1: e.target.value }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="storyParagraph2">الفقرة الثانية</Label>
              <Textarea
                id="storyParagraph2"
                value={form.storyParagraph2}
                onChange={(e) =>
                  setForm((p) => ({ ...p, storyParagraph2: e.target.value }))
                }
              />
            </div>

            <div className="space-y-3 pt-3 border-t border-border-subtle">
              <Label className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-primary" />
                <span>بطاقات المزايا (3 بطاقات)</span>
              </Label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {form.storyHighlights.map((item, idx) => (
                  <div key={idx} className="finance-card-soft p-4 space-y-2.5">
                    <span className="finance-numbers text-xs text-primary font-semibold">
                      0{idx + 1}
                    </span>
                    <Input
                      value={item.title}
                      onChange={(e) =>
                        updateHighlight(idx, "title", e.target.value)
                      }
                      placeholder="عنوان الميزة"
                    />
                    <Textarea
                      value={item.description}
                      onChange={(e) =>
                        updateHighlight(idx, "description", e.target.value)
                      }
                      placeholder="وصف مختصر"
                      className="min-h-[70px]"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Footer & Social */}
        <TabsContent value="footer" className="space-y-5">
          <div className="finance-card p-6 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="footerDescription">وصف المتجر في الفوتر</Label>
              <Textarea
                id="footerDescription"
                value={form.footerDescription}
                onChange={(e) =>
                  setForm((p) => ({ ...p, footerDescription: e.target.value }))
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="whatsappNumber">رقم واتساب (مع رمز الدولة)</Label>
                <Input
                  id="whatsappNumber"
                  value={form.whatsappNumber}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, whatsappNumber: e.target.value }))
                  }
                  placeholder="2010xxxxxxxx"
                  className="finance-numbers text-right"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">رقم الهاتف للاتصال المباشر</Label>
                <Input
                  id="phoneNumber"
                  value={form.phoneNumber || ""}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, phoneNumber: e.target.value }))
                  }
                  placeholder="010xxxxxxxx"
                  className="finance-numbers text-right"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="instagramUrl">رابط إنستغرام</Label>
                <Input
                  id="instagramUrl"
                  value={form.instagramUrl}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, instagramUrl: e.target.value }))
                  }
                  placeholder="https://instagram.com/..."
                  className="finance-numbers text-right"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tiktokUrl">رابط تيك توك</Label>
                <Input
                  id="tiktokUrl"
                  value={form.tiktokUrl}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, tiktokUrl: e.target.value }))
                  }
                  placeholder="https://tiktok.com/@..."
                  className="finance-numbers text-right"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="copyrightText">نص حقوق النشر</Label>
              <Input
                id="copyrightText"
                value={form.copyrightText}
                onChange={(e) =>
                  setForm((p) => ({ ...p, copyrightText: e.target.value }))
                }
              />
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </form>
  );
}
