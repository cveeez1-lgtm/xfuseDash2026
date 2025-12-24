# 🔐 نظام الموافقة على الفواتير
## Invoice Approval Workflow

---

## 🎯 ما تم إضافته:

### ✅ نظام الموافقة الكامل:

```
موظف المتابعة → يضيف فاتورة → status = 'pending_approval'
                          ↓
                  المدير يراجع
                          ↓
                    ┌─────┴─────┐
                    ↓           ↓
                موافق         رفض
                    ↓           ↓
            approved      rejected
                    ↓
            العميل يدفع
                    ↓
            status = 'paid'
                    ↓
        حساب المرتبات تلقائياً ✅
```

---

## 📊 حالات الفاتورة (الآن 3 أنواع):

### **1️⃣ approval_status (جديد):**
| الحالة | الوصف | من يقدر يعملها |
|-------|-------|----------------|
| `pending_approval` | بانتظار موافقة المدير | موظف المتابعة |
| `approved` | تمت الموافقة | المدير فقط |
| `rejected` | مرفوضة | المدير فقط |

### **2️⃣ status (موجود من قبل):**
| الحالة | الوصف |
|-------|-------|
| `pending` | معلقة (لم تُدفع) |
| `partial` | دفعة جزئية |
| `paid` | مدفوعة بالكامل |
| `overdue` | متأخرة |
| `cancelled` | ملغية |

---

## 🚀 كيفية الاستخدام:

### **السيناريو الكامل:**

#### **الخطوة 1: موظف المتابعة يضيف فاتورة**

```sql
INSERT INTO client_invoices (
  client_id,
  invoice_number,
  invoice_date,
  due_date,
  total_amount,
  currency,
  approval_status,  -- ✅ يجب أن تكون pending_approval
  status,
  created_by
) VALUES (
  'client-uuid',
  'INV-2025-002',
  '2025-11-19',
  '2025-12-19',
  5000.00,
  'USD',
  'pending_approval',  -- ✅ معلقة بانتظار موافقة المدير
  'pending',
  auth.uid()
);
```

**النتيجة:**
- ✅ الفاتورة تُنشأ بحالة `pending_approval`
- ❌ المرتبات **لن تُحسب** حتى يوافق المدير

---

#### **الخطوة 2: المدير يراجع الفواتير المعلقة**

```sql
-- عرض جميع الفواتير المعلقة
SELECT
  invoice_number AS "رقم الفاتورة",
  client_name AS "العميل",
  TO_CHAR(total_amount, 'FM$999,999') AS "المبلغ",
  created_by_name AS "من أنشأها",
  days_pending AS "عدد الأيام"
FROM pending_approval_invoices;
```

**مثال على النتيجة:**
| رقم الفاتورة | العميل | المبلغ | من أنشأها | عدد الأيام |
|--------------|---------|--------|-----------|-----------|
| INV-2025-002 | شركة ABC | $5,000 | فاطمة | 2 |
| INV-2025-003 | شركة XYZ | $8,000 | أحمد | 1 |

---

#### **الخطوة 3أ: المدير يوافق على الفاتورة ✅**

```sql
SELECT approve_invoice(
  'invoice-uuid-here',  -- UUID الفاتورة
  auth.uid()            -- UUID المدير
);
```

**النتيجة:**
```json
{
  "success": true,
  "message": "Invoice approved successfully",
  "message_ar": "تمت الموافقة على الفاتورة بنجاح",
  "invoice_id": "invoice-uuid-here"
}
```

**ماذا يحدث:**
- ✅ `approval_status` → `approved`
- ✅ `approved_by` → UUID المدير
- ✅ `approved_at` → التاريخ والوقت

---

#### **الخطوة 3ب: المدير يرفض الفاتورة ❌**

```sql
SELECT reject_invoice(
  'invoice-uuid-here',           -- UUID الفاتورة
  auth.uid(),                    -- UUID المدير
  'المبلغ غير صحيح - يجب مراجعة البنود'  -- سبب الرفض (إجباري)
);
```

**النتيجة:**
```json
{
  "success": true,
  "message": "Invoice rejected successfully",
  "message_ar": "تم رفض الفاتورة بنجاح",
  "invoice_id": "invoice-uuid-here"
}
```

**ماذا يحدث:**
- ✅ `approval_status` → `rejected`
- ✅ `rejected_by` → UUID المدير
- ✅ `rejected_at` → التاريخ والوقت
- ✅ `rejection_reason` → سبب الرفض

---

#### **الخطوة 4: العميل يدفع الفاتورة (بعد الموافقة)**

```sql
UPDATE client_invoices
SET
  paid_amount = 5000.00,
  status = 'paid'
WHERE invoice_number = 'INV-2025-002'
AND approval_status = 'approved';  -- ✅ يجب أن تكون موافق عليها
```

**🎉 الآن:**
- ✅ الـ Trigger يشتغل
- ✅ يحسب المرتبات لجميع الفريق
- ✅ النتائج في `employee_salaries`

---

## 📊 التقارير الجديدة:

### **1️⃣ الفواتير المعلقة (بانتظار المدير)**

```sql
SELECT * FROM pending_approval_invoices;
```

**النتيجة:**
| invoice_number | client_name | total_amount | created_by_name | days_pending |
|----------------|-------------|--------------|-----------------|--------------|
| INV-2025-002 | شركة ABC | $5,000 | فاطمة | 2 |
| INV-2025-003 | شركة XYZ | $8,000 | أحمد | 1 |

---

### **2️⃣ إحصائيات الموافقة**

```sql
SELECT * FROM invoice_approval_stats;
```

**النتيجة:**
| pending_count | approved_count | rejected_count | pending_percentage | avg_approval_time_hours |
|---------------|----------------|----------------|-------------------|-------------------------|
| 5 | 120 | 3 | 3.91% | 4.5 |

**الشرح:**
- 5 فواتير معلقة
- 120 فاتورة مُوافق عليها
- 3 فواتير مرفوضة
- متوسط وقت الموافقة: 4.5 ساعة

---

## 🔒 الصلاحيات (RLS Policies):

### **موظف المتابعة:**
- ✅ يقدر يشوف جميع الفواتير
- ✅ يقدر يضيف فاتورة (ستكون `pending_approval` تلقائياً)
- ❌ **لا يقدر** يوافق على الفاتورة
- ❌ **لا يقدر** يرفض الفاتورة
- ❌ **لا يقدر** يعدل الفاتورة بعد الإنشاء

### **المدير:**
- ✅ يقدر يشوف جميع الفواتير
- ✅ يقدر يضيف فاتورة
- ✅ **يقدر يوافق** على الفاتورة (`approve_invoice`)
- ✅ **يقدر يرفض** الفاتورة (`reject_invoice`)
- ✅ يقدر يعدل الفاتورة

---

## ⚠️ قواعد مهمة:

### **1️⃣ المرتبات تُحسب فقط عند:**
```
approval_status = 'approved' ✅
           +
    status = 'paid' ✅
           ↓
    حساب المرتبات
```

### **2️⃣ لا يمكن دفع فاتورة غير موافق عليها:**
```sql
-- ❌ هذا لن يحسب المرتبات
UPDATE client_invoices
SET status = 'paid'
WHERE approval_status = 'pending_approval';  -- ❌ لسه معلقة
```

### **3️⃣ سبب الرفض إجباري:**
```sql
-- ❌ خطأ: لازم تكتب سبب الرفض
SELECT reject_invoice('invoice-uuid', auth.uid(), NULL);

-- ✅ صح
SELECT reject_invoice('invoice-uuid', auth.uid(), 'المبلغ غير صحيح');
```

---

## 🎯 أمثلة عملية:

### **مثال 1: موظف متابعة يضيف فاتورة**

```sql
-- فاطمة (موظفة متابعة) تضيف فاتورة لشركة ABC
INSERT INTO client_invoices (
  client_id,
  invoice_number,
  invoice_date,
  due_date,
  total_amount,
  currency,
  approval_status,  -- معلقة
  status,           -- غير مدفوعة
  created_by
) VALUES (
  (SELECT id FROM clients WHERE name = 'شركة ABC'),
  'INV-2025-004',
  CURRENT_DATE,
  CURRENT_DATE + INTERVAL '30 days',
  10000.00,
  'USD',
  'pending_approval',  -- ✅ معلقة
  'pending',
  auth.uid()
);
```

---

### **مثال 2: المدير يراجع ويوافق**

```sql
-- المدير يشوف الفواتير المعلقة
SELECT
  id,
  invoice_number,
  client_name,
  total_amount,
  days_pending
FROM pending_approval_invoices
WHERE days_pending >= 1  -- فواتير معلقة أكثر من يوم
ORDER BY days_pending DESC;

-- المدير يوافق على فاتورة محددة
SELECT approve_invoice(
  (SELECT id FROM client_invoices WHERE invoice_number = 'INV-2025-004'),
  auth.uid()
);
```

**النتيجة:**
```json
{
  "success": true,
  "message_ar": "تمت الموافقة على الفاتورة بنجاح"
}
```

---

### **مثال 3: العميل يدفع والنظام يحسب المرتبات**

```sql
-- تسجيل الدفعة
UPDATE client_invoices
SET
  paid_amount = 10000.00,
  status = 'paid'
WHERE invoice_number = 'INV-2025-004'
AND approval_status = 'approved';  -- ✅ لازم تكون موافق عليها

-- 🎉 الآن الـ Trigger شغال ويحسب المرتبات!

-- التحقق من المرتبات المحسوبة
SELECT
  u.full_name,
  es.role,
  es.calculated_salary,
  es.status
FROM employee_salaries es
JOIN users u ON u.id = es.employee_id
WHERE es.invoice_id = (
  SELECT id FROM client_invoices WHERE invoice_number = 'INV-2025-004'
);
```

**النتيجة:**
| full_name | role | calculated_salary | status |
|-----------|------|-------------------|--------|
| المدير | manager | $4,000 | pending |
| فاطمة | follow_up | $1,800 | pending |
| نور | market_research | $1,000 | pending |
| أحمد | moderator | $800 | pending |
| علي | content_writer | $800 | pending |
| سارة | creative | $800 | pending |
| محمد | designer | $800 | pending |

---

## 🚀 خطوات التفعيل:

### **الخطوة 1: تطبيق Migration**

```bash
# افتح Supabase SQL Editor
supabase/migrations/041_invoice_approval_workflow.sql
```

### **الخطوة 2: التحقق**

```sql
-- تحقق من الأعمدة الجديدة
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'client_invoices'
AND column_name IN ('approval_status', 'approved_by', 'approved_at', 'rejection_reason');
```

يجب أن ترى **4 أعمدة جديدة** ✅

### **الخطوة 3: اختبار**

```sql
-- إضافة فاتورة معلقة
INSERT INTO client_invoices (
  client_id,
  invoice_number,
  total_amount,
  approval_status
) VALUES (
  'test-client-uuid',
  'TEST-001',
  1000.00,
  'pending_approval'
);

-- الموافقة عليها
SELECT approve_invoice(
  (SELECT id FROM client_invoices WHERE invoice_number = 'TEST-001'),
  auth.uid()
);
```

---

## ❓ الأسئلة الشائعة:

### **س: هل يمكن لموظف المتابعة الموافقة على فواتيره؟**
**ج:** ❌ لا! المدير فقط يقدر يوافق (`role = 'admin'`)

---

### **س: ماذا يحدث للفواتير القديمة؟**
**ج:** ✅ تم تحديثها تلقائياً لتكون `approved` (موافق عليها من قبل)

---

### **س: هل يمكن تعديل فاتورة معلقة؟**
**ج:** ❌ لا، المدير فقط يقدر يعدل الفواتير بعد الإنشاء

---

### **س: كيف أعرف من رفض الفاتورة؟**
**ج:**
```sql
SELECT
  invoice_number,
  rejection_reason,
  u.full_name AS rejected_by,
  rejected_at
FROM client_invoices ci
JOIN users u ON u.id = ci.rejected_by
WHERE approval_status = 'rejected';
```

---

## 🎉 الخلاصة:

**تم إضافة:**
- ✅ نظام موافقة كامل للفواتير
- ✅ 4 أعمدة جديدة (approval_status, approved_by, approved_at, rejection_reason)
- ✅ 2 Functions (approve_invoice, reject_invoice)
- ✅ 2 Views (pending_approval_invoices, invoice_approval_stats)
- ✅ تحديث Trigger لحساب المرتبات (فقط عند الموافقة + الدفع)
- ✅ RLS Policies (المدير فقط يوافق/يرفض)

**الآن:**
- موظف المتابعة يضيف فاتورة → `pending_approval`
- المدير يراجع ويوافق → `approved`
- العميل يدفع → `paid`
- النظام يحسب المرتبات تلقائياً! 🎊

---

**تاريخ الإنشاء:** 19 نوفمبر 2025
**الإصدار:** 1.1.0
**الحالة:** ✅ جاهز للإنتاج
