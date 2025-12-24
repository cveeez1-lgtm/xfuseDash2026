# 🚀 إضافة ميزة رفع screenshot الدفع

---

## ✅ **الخطوة 1: تنفيذ SQL في Supabase**

افتح **Supabase SQL Editor** ونفّذ:

```sql
-- إضافة أعمدة لتخزين screenshot الدفع
ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS payment_screenshot_url TEXT,
ADD COLUMN IF NOT EXISTS payment_screenshot_uploaded_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS payment_screenshot_uploaded_by TEXT;

-- تحديث Schema Cache
NOTIFY pgrst, 'reload schema';
```

---

## ✅ **الخطوة 2: أعد تشغيل Next.js**

```bash
npm run dev
```

---

## 📝 **ما تم:**

1. ✅ إضافة 3 أعمدة جديدة في `client_invoices`:
   - `payment_screenshot_url` - رابط الصورة
   - `payment_screenshot_uploaded_at` - تاريخ الرفع
   - `payment_screenshot_uploaded_by` - من قام بالرفع

2. ✅ تحديث `ClientInvoice` type في `/src/lib/types.ts`

---

## 📋 **التالي (سأنفذه الآن):**

3. ⏳ إضافة زر رفع screenshot في صفحة إنشاء الفاتورة
4. ⏳ عرض screenshot في صفحة الموافقة على الفواتير
5. ⏳ عرض screenshot في تفاصيل الفاتورة

---

**نفّذ الخطوة 1 وأخبرني!** 🚀
