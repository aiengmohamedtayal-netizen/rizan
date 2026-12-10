import React, { useState } from "react";
import { Plus, Pencil, Trash2, Tag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { MoneyDisplay } from "@/components/MoneyDisplay";
import { useStore } from "@/context/StoreContext";
import type { Coupon } from "@/types/store";

export function AdminCouponsPage() {
  const { coupons, config, createCoupon, updateCoupon, deleteCoupon } =
    useStore();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("10");
  const [minOrderAmount, setMinOrderAmount] = useState("0");
  const [expiresAt, setExpiresAt] = useState("");
  const [active, setActive] = useState(true);

  const openCreate = () => {
    setEditing(null);
    setCode("");
    setType("percent");
    setValue("10");
    setMinOrderAmount("0");
    setExpiresAt("");
    setActive(true);
    setDialogOpen(true);
  };

  const openEdit = (cpn: Coupon) => {
    setEditing(cpn);
    setCode(cpn.code);
    setType(cpn.type);
    setValue(String(cpn.value));
    setMinOrderAmount(String(cpn.minOrderAmount));
    setExpiresAt(cpn.expiresAt || "");
    setActive(cpn.active);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      toast.error("يرجى إدخال كود الخصم");
      return;
    }
    const payload = {
      code: code.trim().toUpperCase(),
      type,
      value: Math.max(1, Number(value) || 0),
      minOrderAmount: Math.max(0, Number(minOrderAmount) || 0),
      expiresAt: expiresAt.trim() || undefined,
      active,
    };

    try {
      if (editing) {
        await updateCoupon(editing.id, payload);
        toast.success(`تم تحديث كود الخصم (${payload.code})`);
      } else {
        await createCoupon(payload);
        toast.success(`تمت إضافة كود الخصم (${payload.code})`);
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر حفظ الكوبون");
    }
  };

  const handleToggleActive = async (cpn: Coupon) => {
    await updateCoupon(cpn.id, { active: !cpn.active });
    toast.success(
      cpn.active ? `تم إيقاف الكود ${cpn.code}` : `تم تفعيل الكود ${cpn.code}`
    );
  };

  const handleDelete = async (cpn: Coupon) => {
    if (!window.confirm(`هل أنت متأكد من حذف كود الخصم "${cpn.code}"؟`)) return;
    await deleteCoupon(cpn.id);
    toast.success(`تم حذف كود الخصم ${cpn.code}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">أكواد الخصم</h1>
          <p className="text-sm text-muted-foreground mt-1">
            أنشئ كوبونات خصم (نسبة مئوية أو مبلغ ثابت) لتعزيز مبيعات المتجر
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>إضافة كود خصم</span>
        </Button>
      </div>

      {coupons.length === 0 ? (
        <div className="finance-card p-12 text-center flex flex-col items-center justify-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center text-primary">
            <Tag className="h-7 w-7" />
          </div>
          <div className="space-y-1 max-w-sm">
            <h2 className="text-base font-bold text-foreground">
              لا توجد أكواد خصم مضافة بعد
            </h2>
            <p className="text-xs text-muted-foreground">
              أضف أول كود خصم مثل RIZAN10 ليتمكن العملاء من تطبيقه عند إتمام الطلب.
            </p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>إنشاء أول كود خصم</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {coupons.map((cpn) => (
            <div
              key={cpn.id}
              className="finance-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="finance-numbers text-lg font-bold text-foreground">
                      {cpn.code}
                    </span>
                    <Badge variant={cpn.active ? "success" : "secondary"}>
                      {cpn.active ? "فعّال" : "متوقف"}
                    </Badge>
                  </div>
                  <Switch
                    checked={cpn.active}
                    onCheckedChange={() => handleToggleActive(cpn)}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span>
                    قيمة الخصم:{" "}
                    {cpn.type === "percent" ? (
                      <span className="finance-numbers font-bold text-primary">
                        {cpn.value}%
                      </span>
                    ) : (
                      <MoneyDisplay
                        amount={cpn.value}
                        currency={config.currency}
                        className="font-bold text-primary"
                      />
                    )}
                  </span>
                  <span>•</span>
                  <span>
                    الحد الأدنى:{" "}
                    {cpn.minOrderAmount > 0 ? (
                      <MoneyDisplay
                        amount={cpn.minOrderAmount}
                        currency={config.currency}
                      />
                    ) : (
                      "بدون حد"
                    )}
                  </span>
                  <span>•</span>
                  <span>
                    مرات الاستخدام:{" "}
                    <span className="finance-numbers font-semibold text-foreground">
                      {cpn.usageCount}
                    </span>
                  </span>
                </div>

                {cpn.expiresAt && (
                  <p className="text-[11px] text-muted-foreground">
                    ينتهي في:{" "}
                    <span className="finance-numbers">{cpn.expiresAt}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEdit(cpn)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>تعديل</span>
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDelete(cpn)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>حذف</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? `تعديل الكوبون: ${editing.code}` : "إضافة كود خصم جديد"}
            </DialogTitle>
            <DialogDescription>
              حدد كود الخصم ونوعه وقيمته والحد الأدنى للطلب
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cpnCode">كود الخصم *</Label>
              <Input
                id="cpnCode"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="مثال: RIZAN10"
                className="finance-numbers text-right uppercase"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>نوع الخصم</Label>
                <Select
                  value={type}
                  onValueChange={(v) => setType(v as "percent" | "fixed")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percent">نسبة مئوية (%)</SelectItem>
                    <SelectItem value="fixed">
                      مبلغ ثابت ({config.currency})
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cpnVal">
                  القيمة ({type === "percent" ? "%" : config.currency})
                </Label>
                <Input
                  id="cpnVal"
                  type="number"
                  min={1}
                  max={type === "percent" ? 100 : undefined}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="finance-numbers"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="cpnMin">الحد الأدنى للطلب</Label>
                <Input
                  id="cpnMin"
                  type="number"
                  min={0}
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                  className="finance-numbers"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cpnExp">تاريخ الانتهاء (اختياري)</Label>
                <Input
                  id="cpnExp"
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="finance-numbers"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-surface-subtle p-3">
              <Label htmlFor="cpnActive" className="text-xs">
                تفعيل الكوبون مباشرة
              </Label>
              <Switch
                id="cpnActive"
                checked={active}
                onCheckedChange={setActive}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                إلغاء
              </Button>
              <Button type="submit">
                {editing ? "حفظ التعديلات" : "إضافة الكوبون"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
