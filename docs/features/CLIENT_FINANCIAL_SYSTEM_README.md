# نظام إدارة العملاء المالي المتقدم - دليل شامل
## Client Financial Management System - Complete Guide

---

## 📋 جدول المحتويات

1. [نظرة عامة](#نظرة-عامة)
2. [الميزات الرئيسية](#الميزات-الرئيسية)
3. [المتطلبات](#المتطلبات)
4. [التثبيت والإعداد](#التثبيت-والإعداد)
5. [هيكل قاعدة البيانات](#هيكل-قاعدة-البيانات)
6. [المكونات](#المكونات)
7. [استخدام النظام](#استخدام-النظام)
8. [الأسئلة الشائعة](#الأسئلة-الشائعة)

---

## 🎯 نظرة عامة

نظام إدارة مالي متكامل مصمم خصيصاً لوكالات التسويق الرقمي، يوفر:

- **إدارة الفواتير** - نظام فواتير شامل مع تتبع الدفعات
- **تتبع الصفقات** - Deal Pipeline لمتابعة مراحل العملاء
- **إدارة الخدمات** - نظام مرن لإدارة خدمات متعددة لكل عميل
- **التقارير المالية** - رسوم بيانية وتحليلات شاملة
- **التذكيرات التلقائية** - إشعارات للمدفوعات المستحقة

---

## ✨ الميزات الرئيسية

### 1️⃣ نظام الفواتير (Invoicing System)

- ✅ إنشاء فواتير بأرقام تلقائية
- ✅ بنود فاتورة متعددة مع تصنيفات
- ✅ تتبع الدفعات (كامل/جزئي/معلق/متأخر)
- ✅ دعم عملات متعددة (USD, EUR, EGP, SAR)
- ✅ إرفاق ملفات للدفعات (screenshots, receipts)
- ✅ حساب تلقائي للمتبقي والمدفوع

### 2️⃣ Deal Pipeline

10 مراحل شاملة لتتبع رحلة العميل:

1. **عميل جديد** (New)
2. **تم التواصل** (Contacted)
3. **جمع المعلومات** (Gathering Info)
4. **بانتظار المعلومات** (Awaiting Info)
5. **تم إرسال العرض** (Proposal Sent)
6. **مفاوضات** (Negotiation)
7. **تم الاتفاق** (Deal Agreed)
8. **عميل نشط** (Active Client)
9. **مكتمل** (Completed)
10. **ملغي** (Cancelled) - مع سبب الإلغاء الإجباري

### 3️⃣ إدارة الخدمات

18 خدمة متخصصة:

**البحث والاستراتيجية:**
- بحث سوقي كامل
- دراسة المنافسين
- تطوير استراتيجية تسويقية

**الهوية البصرية:**
- تصميم شعار
- هوية بصرية كاملة
- دليل استخدام الهوية

**السوشيال ميديا:**
- إدارة حسابات
- تصميم محتوى
- تفاعل وردود

**الإعلانات الممولة:**
- Facebook & Instagram Ads
- Google Ads
- LinkedIn & Twitter Ads

**المحتوى:**
- كتابة محتوى تسويقي
- تصميم جرافيكس
- موشن جرافيكس

**الفيديو:**
- سكريبت وسيناريو
- إنتاج وتصوير
- مونتاج وإخراج

**الفنل والأتوميشن:**
- تصميم قمع مبيعات
- إعداد أنظمة أتوميشن

**الاستشارات:**
- استشارات تسويقية
- تدريب فريق العمل

---

## 📦 المتطلبات

### التقنيات المستخدمة:

```json
{
  "Next.js": "14+",
  "React": "18+",
  "TypeScript": "5+",
  "Supabase": "Latest",
  "Tailwind CSS": "3+",
  "Recharts": "2.10+",
  "date-fns": "3+",
  "react-hook-form": "Latest",
  "zod": "Latest"
}
```

---

## 🚀 التثبيت والإعداد

### الخطوة 1: تثبيت المكتبات

```bash
npm install recharts date-fns react-dropzone
```

### الخطوة 2: تطبيق Migration قاعدة البيانات

1. افتح Supabase SQL Editor
2. انسخ محتويات الملف: `supabase/migrations/033_client_financial_system_fixed.sql`
3. قم بتشغيل الـ SQL

⚠️ **مهم جداً**: استخدم الملف `033_client_financial_system_fixed.sql` وليس `032` - الملف الجديد يحل مشكلة ترتيب الجداول.

### الخطوة 3: التحقق من الجداول

تأكد من إنشاء الجداول السبعة:

```sql
SELECT table_name FROM information_schema.tables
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

### الخطوة 4: التحقق من Storage Bucket

تأكد من وجود bucket باسم `invoice-attachments`:

```sql
SELECT * FROM storage.buckets WHERE name = 'invoice-attachments';
```

---

## 🗄️ هيكل قاعدة البيانات

### الجداول السبعة:

#### 1. `client_deals` - جدول الصفقات
```sql
- id (UUID)
- client_id (FK → clients)
- deal_name (TEXT)
- deal_stage (lead/qualified/proposal/negotiation/won/lost)
- pipeline_stage (10 مراحل)
- expected_value (DECIMAL)
- currency (TEXT)
- probability (INTEGER 0-100)
- expected_close_date (DATE)
- rejection_reason (TEXT) - إجباري عند الإلغاء
- created_by (FK → users)
```

#### 2. `client_invoices` - الفواتير
```sql
- id (UUID)
- client_id (FK → clients)
- invoice_number (TEXT UNIQUE)
- invoice_date (DATE)
- due_date (DATE)
- total_amount (DECIMAL)
- paid_amount (DECIMAL) - default 0
- remaining_amount (DECIMAL GENERATED)
- status (pending/partial/paid/overdue/cancelled)
- currency (TEXT)
```

#### 3. `client_services` - الخدمات
```sql
- id (UUID)
- client_id (FK → clients)
- service_name (TEXT)
- service_category (TEXT)
- price (DECIMAL)
- duration (TEXT)
- status (pending/active/paused/completed/cancelled)
- start_date, end_date (DATE)
- assigned_to (FK → users)
```

#### 4. `invoice_items` - بنود الفواتير
```sql
- id (UUID)
- invoice_id (FK → client_invoices)
- service_id (FK → client_services) - اختياري
- description (TEXT)
- category (ServiceCategory)
- quantity (DECIMAL)
- unit_price (DECIMAL)
- total_price (DECIMAL GENERATED)
```

#### 5. `invoice_payments` - الدفعات
```sql
- id (UUID)
- invoice_id (FK → client_invoices)
- amount (DECIMAL)
- payment_date (DATE)
- payment_method (cash/bank_transfer/check/credit_card/paypal/other)
- reference_number (TEXT)
- notes (TEXT)
```

#### 6. `invoice_attachments` - المرفقات
```sql
- id (UUID)
- invoice_id (FK → client_invoices)
- payment_id (FK → invoice_payments) - اختياري
- file_name (TEXT)
- file_path (TEXT)
- file_type (TEXT)
- file_size (BIGINT)
```

#### 7. `payment_reminders` - التذكيرات
```sql
- id (UUID)
- invoice_id (FK → client_invoices)
- reminder_date (DATE)
- reminder_type (email/sms/in_app/whatsapp)
- status (pending/sent/failed)
- sent_at (TIMESTAMPTZ)
```

---

## 🧩 المكونات

### المكونات المالية (Financial Components)

#### 1. **FinancialOverviewCard**
**الموقع:** `src/components/clients/financial/financial-overview-card.tsx`

**الوظيفة:**
- عرض القيمة الإجمالية للعقد
- شريط تقدم الدفعات
- المبلغ المدفوع والمتبقي
- تاريخ الدفعة التالية مع عد تنازلي

**الاستخدام:**
```tsx
<FinancialOverviewCard
  invoices={clientInvoices}
  totalContractValue={50000}
  currency="USD"
/>
```

#### 2. **PaymentBreakdownChart**
**الموقع:** `src/components/clients/financial/payment-breakdown-chart.tsx`

**الوظيفة:**
- رسم بياني Pie Chart لتوزيع المبالغ
- تصنيف حسب نوع الخدمة
- ألوان مميزة لكل تصنيف

**الاستخدام:**
```tsx
<PaymentBreakdownChart items={invoiceItems} />
```

#### 3. **InvoiceManagementSection**
**الموقع:** `src/components/clients/financial/invoice-management-section.tsx`

**الوظيفة:**
- عرض جميع الفواتير في جدول
- بطاقات ملخص (إجمالي، مدفوع، معلق، متأخر)
- فلترة حسب الحالة

**الاستخدام:**
```tsx
<InvoiceManagementSection
  clientId={client.id}
  invoices={invoices}
  onInvoiceCreated={refetch}
  onInvoiceUpdated={refetch}
/>
```

#### 4. **CreateInvoiceDialog**
**الموقع:** `src/components/clients/financial/create-invoice-dialog.tsx`

**الوظيفة:**
- إنشاء فاتورة جديدة
- إضافة بنود متعددة
- اختيار العملة والتواريخ
- حساب تلقائي للإجمالي

#### 5. **InvoiceDetailsDialog**
**الموقع:** `src/components/clients/financial/invoice-details-dialog.tsx`

**الوظيفة:**
- عرض تفاصيل الفاتورة الكاملة
- البنود والدفعات
- طباعة وتحميل PDF

### مكونات Deal Pipeline

#### 6. **DealPipelineSection**
**الموقع:** `src/components/clients/financial/deal-pipeline-section.tsx`

**الوظيفة:**
- عرض كل الصفقات في مراحل مختلفة
- تمييز الصفقة النشطة
- بطاقات لكل مرحلة مع العدد

**الاستخدام:**
```tsx
<DealPipelineSection
  clientId={client.id}
  deals={deals}
  onDealCreated={refetch}
  onDealUpdated={refetch}
/>
```

#### 7. **CreateDealDialog**
**الموقع:** `src/components/clients/financial/create-deal-dialog.tsx`

**الوظيفة:**
- إنشاء صفقة جديدة
- تحديد المرحلة
- القيمة المتوقعة واحتمال الفوز

#### 8. **DealDetailsDialog**
**الموقع:** `src/components/clients/financial/deal-details-dialog.tsx`

**الوظيفة:**
- عرض وتعديل تفاصيل الصفقة
- **إلزامي:** إدخال سبب الإلغاء عند تغيير الحالة إلى "ملغي"

### مكونات الخدمات

#### 9. **ServicesManagementSection**
**الموقع:** `src/components/clients/financial/services-management-section.tsx`

**الوظيفة:**
- عرض جميع خدمات العميل
- تصنيف حسب النوع
- بطاقات ملخص (إجمالي، نشط، معلق، قيمة شهرية)
- خط زمني للخدمات النشطة

**الاستخدام:**
```tsx
<ServicesManagementSection
  clientId={client.id}
  services={services}
  onServiceCreated={refetch}
  onServiceUpdated={refetch}
/>
```

#### 10. **CreateServiceDialog**
**الموقع:** `src/components/clients/financial/create-service-dialog.tsx`

**الوظيفة:**
- إضافة خدمة جديدة
- اختيار سريع من 18 خدمة
- تحديد السعر والمدة
- تعيين موظف مسؤول

#### 11. **ServiceDetailsDialog**
**الموقع:** `src/components/clients/financial/service-details-dialog.tsx`

**الوظيفة:**
- عرض وتعديل تفاصيل الخدمة
- تغيير الحالة
- تتبع التواريخ

---

## 📱 استخدام النظام

### سيناريو 1: إنشاء صفقة جديدة

1. افتح صفحة تفاصيل العميل
2. اذهب إلى قسم "Deal Pipeline"
3. اضغط "صفقة جديدة"
4. املأ البيانات:
   - اسم الصفقة
   - المرحلة الحالية
   - القيمة المتوقعة
   - احتمال الفوز (0-100%)
5. احفظ

### سيناريو 2: إضافة خدمة للعميل

1. اذهب إلى قسم "إدارة الخدمات"
2. اضغط "خدمة جديدة"
3. اختر من القائمة السريعة أو أدخل يدوياً
4. حدد:
   - السعر الشهري
   - المدة
   - تاريخ البدء والانتهاء
   - القسم المسؤول
5. احفظ

### سيناريو 3: إنشاء فاتورة

1. اذهب إلى قسم "إدارة الفواتير"
2. اضغط "فاتورة جديدة"
3. أدخل:
   - رقم الفاتورة (يتم توليده تلقائياً)
   - التاريخ وتاريخ الاستحقاق
   - العملة
4. أضف بنود:
   - الوصف
   - التصنيف
   - الكمية × السعر
5. أضف ملاحظات إن وجدت
6. احفظ

### سيناريو 4: تسجيل دفعة

1. افتح تفاصيل الفاتورة
2. اضغط "إضافة دفعة"
3. أدخل:
   - المبلغ المدفوع
   - تاريخ الدفعة
   - طريقة الدفع
   - رقم مرجعي (اختياري)
4. ارفع إيصال/سكرينشوت
5. احفظ

→ **سيتم تحديث حالة الفاتورة تلقائياً:**
- إذا المدفوع = الإجمالي → **مدفوعة**
- إذا المدفوع < الإجمالي → **دفعة جزئية**
- إذا تجاوز تاريخ الاستحقاق → **متأخرة**

### سيناريو 5: إلغاء صفقة (مع سبب إجباري)

1. افتح تفاصيل الصفقة
2. اضغط "تعديل"
3. غيّر الحالة إلى "ملغي"
4. سيظهر dialog إلزامي
5. أدخل سبب الإلغاء (مثال: "العميل اختار منافس بسعر أقل")
6. احفظ

---

## 🎨 التخصيص

### الألوان

تم استخدام نظام ألوان متسق:

```typescript
const COLORS = {
  primary: 'indigo-600',      // اللون الأساسي
  secondary: 'purple-600',    // اللون الثانوي
  success: 'emerald-600',     // نجاح
  warning: 'amber-600',       // تحذير
  danger: 'red-600',          // خطر
  info: 'blue-600'            // معلومات
};
```

### إضافة خدمة جديدة

في `src/lib/types.ts`:

```typescript
export const AVAILABLE_SERVICES = [
  // ... الخدمات الموجودة
  {
    id: 'new_service',
    name: 'اسم الخدمة الجديدة',
    category: 'consulting'
  },
] as const;
```

### إضافة عملة جديدة

في جميع Select Components:

```tsx
<SelectContent>
  <SelectItem value="USD">دولار أمريكي (USD)</SelectItem>
  <SelectItem value="AED">درهم إماراتي (AED)</SelectItem>
</SelectContent>
```

---

## 🔐 الأمان (RLS Policies)

جميع الجداول محمية بـ Row Level Security:

```sql
-- مثال: سياسة قراءة الفواتير
CREATE POLICY "Users can view their organization's invoices"
ON client_invoices FOR SELECT
TO authenticated
USING (
  client_id IN (
    SELECT id FROM clients
    WHERE organization_id = auth.uid()
  )
);
```

**الصلاحيات:**
- ✅ المستخدمون يرون فقط بيانات مؤسستهم
- ✅ الإنشاء والتعديل محدود للمستخدمين المصرح لهم
- ✅ الملفات في Storage محمية بسياسات مماثلة

---

## 📊 التقارير والتحليلات

### تقارير متاحة:

1. **Financial Overview**
   - إجمالي القيمة التعاقدية
   - المدفوع vs المتبقي
   - نسبة التحصيل

2. **Payment Breakdown**
   - توزيع المبالغ حسب الخدمة
   - Pie Chart تفاعلي

3. **Deal Pipeline Analytics**
   - عدد الصفقات في كل مرحلة
   - معدل التحويل
   - القيمة المتوقعة الإجمالية

4. **Services Report**
   - الخدمات النشطة
   - القيمة الشهرية المتكررة (MRR)
   - توزيع حسب التصنيف

---

## ❓ الأسئلة الشائعة

### Q1: كيف أضيف صورة دفعة؟

**A:** في تفاصيل الفاتورة، عند إضافة دفعة جديدة، ستجد زر "ارفع إيصال" - اختر الصورة وسيتم رفعها تلقائياً لـ Supabase Storage.

### Q2: هل يمكن تعديل فاتورة بعد إنشائها؟

**A:** نعم، من خلال تفاصيل الفاتورة يمكنك تعديل جميع البيانات ما عدا المبالغ المدفوعة (لأنها مرتبطة بسجلات دفعات).

### Q3: كيف يتم حساب حالة الفاتورة تلقائياً؟

**A:** يوجد Trigger في قاعدة البيانات:
```sql
CREATE OR REPLACE FUNCTION update_invoice_status()
```
يتم تشغيله عند كل دفعة لتحديث:
- `paid_amount`
- `remaining_amount`
- `status`

### Q4: ماذا يحدث إذا حذفت عميل؟

**A:** **CASCADE DELETE** - سيتم حذف:
- جميع الصفقات
- جميع الفواتير
- جميع الخدمات
- جميع البنود والدفعات المرتبطة

⚠️ **تحذير:** لا يمكن التراجع!

### Q5: كيف أستخدم نظام التذكيرات؟

**A:** التذكيرات يتم إنشاؤها تلقائياً:
- عند إنشاء فاتورة
- قبل 7 أيام من الاستحقاق
- قبل 3 أيام من الاستحقاق
- يوم الاستحقاق
- بعد التأخير

يمكنك تخصيص هذا في جدول `payment_reminders`.

### Q6: هل يدعم النظام فواتير متعددة العملات؟

**A:** نعم! كل فاتورة لها عملة خاصة (USD, EUR, EGP, SAR) والتقارير تعرض بالعملة الأصلية.

### Q7: كيف أتتبع الخدمات المتكررة (مثل إدارة سوشيال ميديا الشهرية)؟

**A:**
1. أضف الخدمة مع `status: 'active'`
2. حدد `price` (المبلغ الشهري)
3. حدد `duration: 'شهري'`
4. النظام سيعرضها في "الخدمات النشطة - الخط الزمني"

### Q8: ماذا لو أردت تصدير الفواتير إلى PDF؟

**A:** في `invoice-details-dialog.tsx` يوجد أزرار:
- **طباعة**: يفتح نافذة طباعة المتصفح
- **تحميل PDF**: TODO - يمكنك ربطه بـ library مثل `jsPDF` أو استخدام API خارجي

---

## 🎓 أمثلة متقدمة

### مثال 1: جلب جميع الفواتير المتأخرة

```typescript
const { data: overdueInvoices } = await supabase
  .from('client_invoices')
  .select('*, clients(*)')
  .eq('status', 'overdue')
  .order('due_date', { ascending: true });
```

### مثال 2: حساب إجمالي الإيرادات لعميل معين

```typescript
const { data } = await supabase
  .from('client_invoices')
  .select('paid_amount')
  .eq('client_id', clientId);

const totalRevenue = data?.reduce((sum, inv) => sum + inv.paid_amount, 0) || 0;
```

### مثال 3: الحصول على الخدمات النشطة مع التفاصيل

```typescript
const { data: activeServices } = await supabase
  .from('client_services')
  .select(`
    *,
    clients(name),
    assigned_to:users(full_name)
  `)
  .eq('status', 'active')
  .order('created_at', { ascending: false });
```

---

## 🛠️ الصيانة والتحديثات

### التحديثات المستقبلية المقترحة:

1. **Automated Invoicing** - فواتير تلقائية للخدمات المتكررة
2. **Email Integration** - إرسال الفواتير عبر البريد الإلكتروني
3. **Payment Gateway** - ربط مع Stripe/PayPal
4. **Advanced Analytics** - تقارير أكثر تفصيلاً
5. **Multi-Currency Exchange Rates** - أسعار صرف تلقائية
6. **PDF Generation** - توليد PDF مخصص بلوجو الشركة

---

## 📞 الدعم والمساعدة

إذا واجهت أي مشاكل:

1. تحقق من Console للأخطاء
2. راجع سياسات RLS في Supabase
3. تأكد من تشغيل الـ Migration الصحيح (033)
4. راجع هذا الملف للمرجعية

---

## ✅ Checklist التنصيب

- [ ] تثبيت المكتبات: `recharts`, `date-fns`, `react-dropzone`
- [ ] تشغيل SQL Migration: `033_client_financial_system_fixed.sql`
- [ ] التحقق من إنشاء الجداول السبعة
- [ ] التحقق من Storage Bucket: `invoice-attachments`
- [ ] التحقق من RLS Policies
- [ ] نسخ المكونات إلى المشروع
- [ ] تحديث `src/lib/types.ts`
- [ ] اختبار إنشاء صفقة
- [ ] اختبار إنشاء خدمة
- [ ] اختبار إنشاء فاتورة
- [ ] اختبار إضافة دفعة
- [ ] اختبار رفع ملف

---

## 🎉 الخلاصة

لديك الآن نظام إدارة مالي متكامل يوفر:

✅ إدارة فواتير احترافية
✅ تتبع صفقات بـ 10 مراحل
✅ إدارة 18 خدمة مختلفة
✅ تقارير ورسوم بيانية
✅ تذكيرات تلقائية
✅ أمان عالي مع RLS
✅ واجهة مستخدم جميلة ومتجاوبة

**Good luck! 🚀**

---

*آخر تحديث: نوفمبر 2025*
*الإصدار: 1.0.0*
