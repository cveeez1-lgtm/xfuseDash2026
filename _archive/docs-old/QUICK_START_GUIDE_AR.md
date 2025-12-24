# 🚀 دليل التنصيب السريع - النظام المالي لإدارة العملاء

## ⏱️ الوقت المتوقع: 10-15 دقيقة

---

## 📋 الخطوات

### 1️⃣ تثبيت المكتبات المطلوبة

```bash
npm install recharts date-fns react-dropzone
```

أو إذا كنت تستخدم yarn:

```bash
yarn add recharts date-fns react-dropzone
```

**ماذا نثبت؟**
- `recharts` - للرسوم البيانية الجميلة
- `date-fns` - للتعامل مع التواريخ بالعربية
- `react-dropzone` - لرفع الملفات والصور

---

### 2️⃣ تطبيق قاعدة البيانات (Database Migration)

#### أ) افتح Supabase Dashboard
1. اذهب إلى [Supabase Dashboard](https://app.supabase.com)
2. اختر مشروعك
3. من القائمة الجانبية، اضغط على **SQL Editor**

#### ب) نفذ الـ SQL
1. افتح الملف: `supabase/migrations/033_client_financial_system_fixed.sql`
2. انسخ **كامل** محتويات الملف
3. الصقها في SQL Editor
4. اضغط **Run** أو `Ctrl+Enter`

⏳ **انتظر حتى تنتهي العملية** (قد تستغرق 30-60 ثانية)

✅ **إذا نجحت**: سترى رسالة "Success. No rows returned"

❌ **إذا فشلت**:
- تأكد من استخدام الملف `033` وليس `032`
- تحقق من أن الجداول غير موجودة مسبقاً
- راجع رسالة الخطأ وأرسلها للمطور

---

### 3️⃣ التحقق من التنصيب

#### أ) تحقق من الجداول

في SQL Editor، نفذ:

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN (
  'client_deals',
  'client_invoices',
  'client_services',
  'invoice_items',
  'invoice_payments',
  'invoice_attachments',
  'payment_reminders'
);
```

**يجب أن ترى 7 جداول** ✅

#### ب) تحقق من Storage Bucket

```sql
SELECT name, public
FROM storage.buckets
WHERE name = 'invoice-attachments';
```

**يجب أن ترى bucket واحد** ✅

---

### 4️⃣ التحقق من الأكواد

تأكد من وجود الملفات التالية:

**مكونات الفواتير:**
- ✅ `src/components/clients/financial/financial-overview-card.tsx`
- ✅ `src/components/clients/financial/payment-breakdown-chart.tsx`
- ✅ `src/components/clients/financial/invoice-management-section.tsx`
- ✅ `src/components/clients/financial/create-invoice-dialog.tsx`
- ✅ `src/components/clients/financial/invoice-details-dialog.tsx`

**مكونات Deal Pipeline:**
- ✅ `src/components/clients/financial/deal-pipeline-section.tsx`
- ✅ `src/components/clients/financial/create-deal-dialog.tsx`
- ✅ `src/components/clients/financial/deal-details-dialog.tsx`

**مكونات الخدمات:**
- ✅ `src/components/clients/financial/services-management-section.tsx`
- ✅ `src/components/clients/financial/create-service-dialog.tsx`
- ✅ `src/components/clients/financial/service-details-dialog.tsx`

**TypeScript Types:**
- ✅ تحديثات في `src/lib/types.ts`

---

### 5️⃣ اختبار النظام

#### اختبار سريع:

1. **شغّل المشروع:**
```bash
npm run dev
```

2. **اذهب إلى صفحة عميل**

3. **جرّب إنشاء صفقة:**
   - اضغط "صفقة جديدة"
   - املأ البيانات
   - احفظ
   - تأكد من ظهورها في القائمة

4. **جرّب إضافة خدمة:**
   - اضغط "خدمة جديدة"
   - اختر من القائمة السريعة
   - احفظ
   - تأكد من ظهورها

5. **جرّب إنشاء فاتورة:**
   - اضغط "فاتورة جديدة"
   - أضف بند واحد على الأقل
   - احفظ
   - تأكد من حساب الإجمالي بشكل صحيح

---

## 🎯 الخطوات التالية

بعد التنصيب الناجح:

### 1. **دمج المكونات في صفحة العميل**

في `src/app/(app)/clients/[id]/page.tsx` (أو حسب هيكل مشروعك):

```tsx
import { FinancialOverviewCard } from '@/components/clients/financial/financial-overview-card';
import { PaymentBreakdownChart } from '@/components/clients/financial/payment-breakdown-chart';
import { InvoiceManagementSection } from '@/components/clients/financial/invoice-management-section';
import { DealPipelineSection } from '@/components/clients/financial/deal-pipeline-section';
import { ServicesManagementSection } from '@/components/clients/financial/services-management-section';

export default function ClientDetailsPage({ params }: { params: { id: string } }) {
  // ... جلب البيانات من Supabase

  return (
    <div className="space-y-6">
      {/* البطاقة المالية */}
      <FinancialOverviewCard
        invoices={invoices}
        totalContractValue={client.total_contract_value}
        currency="USD"
      />

      {/* Deal Pipeline */}
      <DealPipelineSection
        clientId={params.id}
        deals={deals}
        onDealCreated={refetch}
        onDealUpdated={refetch}
      />

      {/* الخدمات */}
      <ServicesManagementSection
        clientId={params.id}
        services={services}
        onServiceCreated={refetch}
        onServiceUpdated={refetch}
      />

      {/* الفواتير */}
      <InvoiceManagementSection
        clientId={params.id}
        invoices={invoices}
        onInvoiceCreated={refetch}
        onInvoiceUpdated={refetch}
      />

      {/* الرسم البياني */}
      <PaymentBreakdownChart items={allInvoiceItems} />
    </div>
  );
}
```

### 2. **جلب البيانات من Supabase**

```typescript
// مثال: جلب الفواتير
const { data: invoices, refetch } = useQuery({
  queryKey: ['invoices', clientId],
  queryFn: async () => {
    const { data, error } = await supabase
      .from('client_invoices')
      .select(`
        *,
        items:invoice_items(*),
        payments:invoice_payments(*)
      `)
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }
});

// مثال: جلب الصفقات
const { data: deals } = useQuery({
  queryKey: ['deals', clientId],
  queryFn: async () => {
    const { data, error } = await supabase
      .from('client_deals')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }
});

// مثال: جلب الخدمات
const { data: services } = useQuery({
  queryKey: ['services', clientId],
  queryFn: async () => {
    const { data, error } = await supabase
      .from('client_services')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }
});
```

### 3. **تخصيص الألوان والتصميم**

راجع ملف `CLIENT_FINANCIAL_SYSTEM_README.md` قسم "التخصيص"

---

## ⚠️ مشاكل شائعة وحلولها

### المشكلة 1: "relation 'client_services' does not exist"

**الحل:**
- تأكد من استخدام الملف `033_client_financial_system_fixed.sql` وليس `032`
- الملف الجديد يحل مشكلة ترتيب إنشاء الجداول

### المشكلة 2: "permission denied for table"

**الحل:**
- تحقق من سياسات RLS في Supabase
- تأكد من أن المستخدم مسجل دخول
- راجع الـ Policies في SQL Editor

### المشكلة 3: الرسوم البيانية لا تظهر

**الحل:**
- تأكد من تثبيت `recharts`: `npm install recharts`
- تحقق من وجود بيانات في `invoice_items`
- افحص الـ Console للأخطاء

### المشكلة 4: "Cannot read property of undefined"

**الحل:**
- تأكد من تحديث `src/lib/types.ts` بالأنواع الجديدة
- راجع TypeScript errors في المشروع
- أعد تشغيل الـ Dev Server

---

## 📞 هل تحتاج مساعدة؟

إذا واجهت مشكلة:

1. ✅ راجع الـ Console للأخطاء
2. ✅ تحقق من Supabase Logs
3. ✅ راجع ملف `CLIENT_FINANCIAL_SYSTEM_README.md` للتفاصيل الكاملة
4. ✅ تأكد من تطبيق جميع الخطوات بالترتيب

---

## ✅ Checklist النهائي

قبل البدء في الاستخدام، تأكد من:

- [ ] تثبيت جميع المكتبات
- [ ] تشغيل SQL Migration بنجاح
- [ ] ظهور 7 جداول في قاعدة البيانات
- [ ] وجود Storage Bucket للمرفقات
- [ ] نسخ جميع الـ Components
- [ ] تحديث TypeScript Types
- [ ] اختبار إنشاء صفقة ✓
- [ ] اختبار إضافة خدمة ✓
- [ ] اختبار إنشاء فاتورة ✓
- [ ] دمج المكونات في صفحة العميل

---

## 🎉 تهانينا!

أصبح لديك الآن نظام إدارة مالي احترافي يشمل:

✅ **إدارة الفواتير** - مع تتبع الدفعات والمرفقات
✅ **Deal Pipeline** - 10 مراحل لتتبع رحلة العميل
✅ **إدارة الخدمات** - 18 خدمة متخصصة
✅ **تقارير ورسوم بيانية** - تحليلات شاملة
✅ **تذكيرات تلقائية** - للمدفوعات المستحقة

**ابدأ الاستخدام الآن! 🚀**

---

*للمزيد من التفاصيل، راجع: `CLIENT_FINANCIAL_SYSTEM_README.md`*
