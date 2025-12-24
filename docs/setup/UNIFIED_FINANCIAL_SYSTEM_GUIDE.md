# 🏦 النظام المالي الموحد الشامل
## Unified Financial Management System - Complete Guide

---

## 📋 جدول المحتويات

1. [نظرة عامة](#نظرة-عامة)
2. [هيكل النظام](#هيكل-النظام)
3. [الجداول الجديدة](#الجداول-الجديدة)
4. [نظام المرتبات التلقائي](#نظام-المرتبات-التلقائي)
5. [التقارير المالية](#التقارير-المالية)
6. [التثبيت والإعداد](#التثبيت-والإعداد)
7. [أمثلة الاستخدام](#أمثلة-الاستخدام)
8. [الأسئلة الشائعة](#الأسئلة-الشائعة)

---

## 🎯 نظرة عامة

نظام مالي متكامل يجمع بين **3 أنظمة منفصلة** في منظومة واحدة:

### ✅ ما تم دمجه:

```
📊 النظام المالي الموحد
├── 💰 الإيرادات (Revenue)
│   ├── Client Deals (الصفقات)
│   ├── Client Invoices (الفواتير)
│   ├── Client Services (الخدمات)
│   └── Invoice Payments (الدفعات)
│
├── 💸 المصروفات (Expenses)
│   ├── Company Expenses (المصاريف العامة)
│   ├── Accounts Subscriptions (الاشتراكات)
│   └── Employee Salaries (المرتبات)
│
├── 👥 إدارة الفرق (Team Management)
│   ├── Client Team Assignments (تعيين الفريق)
│   └── Employee Percentage Config (النسب المئوية)
│
└── 📈 التقارير والتحليلات (Reports & Analytics)
    ├── Monthly Revenue Report
    ├── Monthly Expenses Report
    ├── Monthly Salary Report
    └── Comprehensive Financial Report
```

---

## 🏗️ هيكل النظام

### **1️⃣ النظام الحالي (تم الربط)**

| الجدول | الوصف | الحالة |
|--------|-------|--------|
| `clients` | العملاء | ✅ موجود |
| `client_deals` | الصفقات | ✅ موجود |
| `client_invoices` | الفواتير | ✅ موجود |
| `client_services` | الخدمات | ✅ موجود |
| `invoice_payments` | الدفعات | ✅ موجود |
| `accounts` | الحسابات والاشتراكات | ✅ موجود |

### **2️⃣ النظام الجديد (تم الإضافة)**

| الجدول | الوصف | الغرض |
|--------|-------|-------|
| `company_expenses` | المصاريف العامة | تتبع جميع مصروفات الشركة |
| `employee_percentage_config` | نسب الموظفين | تحديد نسب الرواتب (8%, 18%, 10%, إلخ) |
| `client_team_assignments` | تعيين الفريق للعملاء | ربط الموظفين بالعملاء |
| `employee_salaries` | المرتبات المحسوبة | حساب تلقائي للمرتبات |

---

## 🆕 الجداول الجديدة

### 1️⃣ `company_expenses` - المصاريف العامة

#### الأعمدة الرئيسية:
```sql
- expense_name          -- اسم المصروف
- expense_category      -- الفئة (12 فئة)
- amount                -- المبلغ
- currency              -- العملة
- is_recurring          -- مصروف متكرر؟
- recurring_frequency   -- تكرار (يومي/أسبوعي/شهري/ربع سنوي/سنوي)
- expense_date          -- تاريخ المصروف
- status                -- الحالة (pending/paid/overdue/cancelled)
- account_id            -- ربط باشتراك (اختياري)
```

#### الفئات المتاحة (12 فئة):
1. **rent** - إيجار المكتب
2. **utilities** - فواتير (كهرباء، مياه، إنترنت)
3. **equipment** - معدات وأجهزة
4. **software** - برمجيات واشتراكات
5. **marketing** - تسويق وإعلانات
6. **transportation** - مواصلات
7. **maintenance** - صيانة
8. **office_supplies** - مستلزمات مكتبية
9. **legal** - قانوني ومحاسبة
10. **insurance** - تأمينات
11. **training** - تدريب وتطوير
12. **other** - أخرى

#### مثال:
```sql
INSERT INTO company_expenses (
  expense_name,
  expense_category,
  amount,
  currency,
  is_recurring,
  recurring_frequency,
  expense_date,
  status
) VALUES (
  'إيجار المكتب - نوفمبر',
  'rent',
  5000.00,
  'USD',
  true,
  'monthly',
  '2025-11-01',
  'paid'
);
```

---

### 2️⃣ `employee_percentage_config` - نسب الموظفين

#### النسب الافتراضية (مُدخلة تلقائياً):

| الدور | role_name | النسبة | الوصف |
|-------|-----------|--------|-------|
| المودريتور | `moderator` | **8%** | المسؤول عن رفع العميل على الموقع |
| قسم المتابعة | `follow_up` | **18%** | المسؤول عن متابعة العميل |
| كاتب المحتوى | `content_writer` | **8%** | المسؤول عن كتابة المحتوى |
| الكريتف | `creative` | **8%** | المسؤول عن الأفكار الإبداعية |
| المصمم | `designer` | **8%** | المسؤول عن التصميم |
| الماركت ريسرش | `market_research` | **10%** | المسؤول عن بحث السوق |
| المدير | `manager` | **40%** | الباقي يذهب للمدير |

**المجموع:** 100% ✅

#### تعديل النسب:
```sql
UPDATE employee_percentage_config
SET percentage = 20.00
WHERE role_name = 'follow_up';
```

---

### 3️⃣ `client_team_assignments` - تعيين الفريق

#### الغرض:
ربط **موظف** بـ **عميل** مع تحديد **دوره**.

#### الأعمدة:
```sql
- client_id           -- UUID العميل
- employee_id         -- UUID الموظف
- role                -- الدور (moderator, follow_up, إلخ)
- custom_percentage   -- نسبة مخصصة (اختياري)
- is_active           -- هل التعيين نشط؟
```

#### مثال:
```sql
-- تعيين موظف "أحمد" كمودريتور للعميل "شركة XYZ"
INSERT INTO client_team_assignments (
  client_id,
  employee_id,
  role,
  is_active
) VALUES (
  'client-uuid-here',
  'ahmed-uuid-here',
  'moderator',
  true
);

-- تعيين موظفة "فاطمة" كمتابعة مع نسبة مخصصة 20%
INSERT INTO client_team_assignments (
  client_id,
  employee_id,
  role,
  custom_percentage,
  is_active
) VALUES (
  'client-uuid-here',
  'fatma-uuid-here',
  'follow_up',
  20.00,
  true
);
```

---

### 4️⃣ `employee_salaries` - المرتبات المحسوبة

#### كيف يعمل:
- ✅ **تلقائياً** عند دفع الفاتورة (status = 'paid')
- ✅ يحسب لكل موظف مُعين للعميل
- ✅ يستخدم النسبة (افتراضية أو مخصصة)

#### الأعمدة:
```sql
- employee_id          -- UUID الموظف
- month, year          -- الفترة (شهر/سنة)
- client_id, invoice_id -- العميل والفاتورة
- role                 -- الدور
- percentage_used      -- النسبة المستخدمة
- base_amount          -- المبلغ المدفوع من العميل
- calculated_salary    -- المرتب المحسوب
- status               -- الحالة (pending/approved/paid/cancelled)
```

#### مثال تلقائي:
```
فاتورة رقم INV-001:
  - client_id: xyz
  - paid_amount: $10,000
  - status: paid

الفريق المعين:
  1. أحمد (moderator) → 8% → $800
  2. فاطمة (follow_up) → 18% → $1,800
  3. علي (content_writer) → 8% → $800
  4. سارة (creative) → 8% → $800
  5. محمد (designer) → 8% → $800
  6. نور (market_research) → 10% → $1,000
  7. مدير (manager) → 40% → $4,000

المجموع = $10,000 ✅
```

---

## ⚙️ نظام المرتبات التلقائي

### **كيف يعمل النظام؟**

#### 📌 الخطوات:

```mermaid
graph LR
A[العميل يدفع الفاتورة] --> B[تحديث status = paid]
B --> C[Trigger يُشغَّل تلقائياً]
C --> D[Function: calculate_employee_salaries_on_payment]
D --> E[جلب فريق العمل المعين]
E --> F[حساب نسبة كل موظف]
F --> G[إدخال المرتبات في employee_salaries]
G --> H[الحالة: pending]
```

#### 📌 الشروط:
1. ✅ الفاتورة يجب أن تكون **مدفوعة بالكامل** (status = 'paid')
2. ✅ العميل يجب أن يكون له **فريق معين** (client_team_assignments)
3. ✅ الفريق يجب أن يكون **نشط** (is_active = true)

#### 📌 الـ Trigger:
```sql
CREATE TRIGGER trigger_calculate_salaries_on_invoice_update
AFTER UPDATE OF status, paid_amount ON client_invoices
FOR EACH ROW
WHEN (NEW.status = 'paid' AND OLD.status != 'paid')
EXECUTE FUNCTION calculate_employee_salaries_on_payment();
```

### **النسبة المخصصة vs الافتراضية:**

- إذا كانت `custom_percentage` موجودة → استخدمها
- إذا لم تكن موجودة → استخدم النسبة من `employee_percentage_config`

---

## 📊 التقارير المالية

### **1️⃣ تقرير الإيرادات الشهرية**

```sql
SELECT * FROM monthly_revenue_report
WHERE year = 2025 AND month_num = 11;
```

**النتيجة:**
| month | year | total_invoices | total_clients | total_revenue | total_paid | total_remaining |
|-------|------|----------------|---------------|---------------|------------|-----------------|
| 2025-11-01 | 2025 | 15 | 8 | $120,000 | $80,000 | $40,000 |

---

### **2️⃣ تقرير المصاريف الشهرية**

```sql
SELECT * FROM monthly_expenses_report
WHERE year = 2025 AND month_num = 11
ORDER BY total_amount DESC;
```

**النتيجة:**
| month | expense_category | total_expenses | total_amount |
|-------|------------------|----------------|--------------|
| 2025-11-01 | rent | 1 | $5,000 |
| 2025-11-01 | software | 5 | $3,200 |
| 2025-11-01 | utilities | 3 | $1,800 |

---

### **3️⃣ تقرير المرتبات الشهرية**

```sql
SELECT * FROM monthly_salary_report
WHERE year = 2025 AND month = 11;
```

**النتيجة:**
| year | month | role | total_employees | total_salaries |
|------|-------|------|-----------------|----------------|
| 2025 | 11 | follow_up | 3 | $12,000 |
| 2025 | 11 | moderator | 2 | $5,000 |
| 2025 | 11 | designer | 4 | $8,000 |

---

### **4️⃣ التقرير المالي الشامل** ⭐

```sql
SELECT * FROM get_comprehensive_financial_report(2025, 11, 'USD');
```

**النتيجة:**
| category | description | amount | percentage |
|----------|-------------|--------|------------|
| revenue | إجمالي الإيرادات | $120,000 | 100.00% |
| expenses | المصاريف العامة | $10,000 | 8.33% |
| salaries | المرتبات | $60,000 | 50.00% |
| accounts | تكاليف الاشتراكات | $5,000 | 4.17% |
| net_profit | **صافي الربح** | **$45,000** | **37.50%** |

### **المعادلة:**
```
صافي الربح = الإيرادات - (المصاريف + المرتبات + الاشتراكات)
$45,000 = $120,000 - ($10,000 + $60,000 + $5,000)
```

---

## 🚀 التثبيت والإعداد

### **الخطوة 1: تطبيق Migration**

1. افتح **Supabase SQL Editor**
2. انسخ محتويات الملف:
   ```
   supabase/migrations/040_unified_financial_system.sql
   ```
3. **الصق واضغط Run** ▶️

### **الخطوة 2: التحقق من الجداول**

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN (
  'company_expenses',
  'employee_percentage_config',
  'client_team_assignments',
  'employee_salaries'
);
```

يجب أن ترى **4 جداول جديدة** ✅

### **الخطوة 3: التحقق من النسب**

```sql
SELECT role_name_ar, percentage
FROM employee_percentage_config
ORDER BY percentage DESC;
```

يجب أن ترى:
```
المدير              → 40%
قسم المتابعة        → 18%
الماركت ريسرش      → 10%
المودريتور          → 8%
كاتب المحتوى        → 8%
الكريتف             → 8%
المصمم              → 8%
```

---

## 💡 أمثلة الاستخدام

### **مثال 1: إضافة مصروف شهري (إيجار)**

```sql
INSERT INTO company_expenses (
  expense_name,
  expense_category,
  amount,
  currency,
  is_recurring,
  recurring_frequency,
  expense_date,
  due_date,
  status,
  vendor_name,
  created_by
) VALUES (
  'إيجار المكتب - ديسمبر 2025',
  'rent',
  5000.00,
  'USD',
  true,
  'monthly',
  '2025-12-01',
  '2025-12-05',
  'pending',
  'شركة العقارات المحدودة',
  auth.uid()
);
```

---

### **مثال 2: تعيين فريق لعميل جديد**

```sql
-- العميل: شركة Tech Solutions
-- الفريق:
-- 1. أحمد (المودريتور)
-- 2. فاطمة (المتابعة)
-- 3. علي (كاتب المحتوى)
-- 4. سارة (الكريتف)
-- 5. محمد (المصمم)
-- 6. نور (الماركت ريسرش)
-- 7. المدير (تلقائي)

INSERT INTO client_team_assignments (client_id, employee_id, role, is_active) VALUES
('tech-solutions-uuid', 'ahmed-uuid', 'moderator', true),
('tech-solutions-uuid', 'fatma-uuid', 'follow_up', true),
('tech-solutions-uuid', 'ali-uuid', 'content_writer', true),
('tech-solutions-uuid', 'sara-uuid', 'creative', true),
('tech-solutions-uuid', 'mohamed-uuid', 'designer', true),
('tech-solutions-uuid', 'noor-uuid', 'market_research', true),
('tech-solutions-uuid', 'manager-uuid', 'manager', true);
```

---

### **مثال 3: إنشاء فاتورة ودفعها**

```sql
-- 1. إنشاء الفاتورة
INSERT INTO client_invoices (
  client_id,
  invoice_number,
  invoice_date,
  due_date,
  total_amount,
  paid_amount,
  status,
  currency,
  created_by
) VALUES (
  'tech-solutions-uuid',
  'INV-2025-001',
  '2025-11-19',
  '2025-12-19',
  10000.00,
  0.00,
  'pending',
  'USD',
  auth.uid()
);

-- 2. تسجيل الدفعة
UPDATE client_invoices
SET
  paid_amount = 10000.00,
  status = 'paid'
WHERE invoice_number = 'INV-2025-001';

-- 🎉 الآن الـ Trigger سيحسب المرتبات تلقائياً!

-- 3. التحقق من المرتبات
SELECT
  u.full_name,
  es.role,
  es.percentage_used,
  es.calculated_salary,
  es.status
FROM employee_salaries es
JOIN users u ON u.id = es.employee_id
WHERE es.invoice_id = (SELECT id FROM client_invoices WHERE invoice_number = 'INV-2025-001');
```

**النتيجة:**
| full_name | role | percentage_used | calculated_salary | status |
|-----------|------|-----------------|-------------------|--------|
| أحمد | moderator | 8.00 | $800 | pending |
| فاطمة | follow_up | 18.00 | $1,800 | pending |
| علي | content_writer | 8.00 | $800 | pending |
| سارة | creative | 8.00 | $800 | pending |
| محمد | designer | 8.00 | $800 | pending |
| نور | market_research | 10.00 | $1,000 | pending |
| المدير | manager | 40.00 | $4,000 | pending |

---

### **مثال 4: الموافقة على المرتبات**

```sql
-- الموافقة على جميع مرتبات شهر نوفمبر
UPDATE employee_salaries
SET
  status = 'approved',
  approved_by = auth.uid(),
  approved_at = NOW()
WHERE year = 2025
AND month = 11
AND status = 'pending';
```

---

### **مثال 5: استخراج تقرير شامل**

```sql
-- تقرير نوفمبر 2025
SELECT
  description AS "البند",
  amount AS "المبلغ",
  percentage AS "النسبة %"
FROM get_comprehensive_financial_report(2025, 11, 'USD')
ORDER BY
  CASE category
    WHEN 'revenue' THEN 1
    WHEN 'expenses' THEN 2
    WHEN 'salaries' THEN 3
    WHEN 'accounts' THEN 4
    WHEN 'net_profit' THEN 5
  END;
```

---

## ❓ الأسئلة الشائعة

### **Q1: ماذا لو لم أُعيّن موظفين لعميل؟**
**A:** لن يتم حساب أي مرتبات. النظام يحسب فقط للموظفين المُعينين في `client_team_assignments`.

---

### **Q2: هل يمكنني تغيير النسب لعميل معين؟**
**A:** نعم! استخدم `custom_percentage` في جدول `client_team_assignments`:
```sql
INSERT INTO client_team_assignments (
  client_id,
  employee_id,
  role,
  custom_percentage
) VALUES (
  'special-client-uuid',
  'employee-uuid',
  'follow_up',
  25.00  -- نسبة مخصصة 25% بدلاً من 18%
);
```

---

### **Q3: كيف أعطل موظف من فريق عميل؟**
**A:** اضبط `is_active = false`:
```sql
UPDATE client_team_assignments
SET
  is_active = false,
  removed_date = CURRENT_DATE
WHERE client_id = 'client-uuid'
AND employee_id = 'employee-uuid';
```

---

### **Q4: هل يمكنني ربط مصروف بحساب (account)؟**
**A:** نعم! مثال:
```sql
-- إضافة مصروف لاشتراك Adobe Creative Cloud
INSERT INTO company_expenses (
  expense_name,
  expense_category,
  amount,
  account_id,  -- ربط بحساب Adobe
  expense_date,
  status
) VALUES (
  'Adobe Creative Cloud - November',
  'software',
  79.99,
  (SELECT id FROM accounts WHERE site_name = 'Adobe Creative Cloud'),
  '2025-11-01',
  'paid'
);
```

---

### **Q5: كيف أحسب مرتبات يدوياً (إذا لم تُحسب تلقائياً)؟**
**A:** استخدم الـ Function يدوياً:
```sql
-- تشغيل الحساب لفاتورة محددة
SELECT calculate_employee_salaries_on_payment()
FROM client_invoices
WHERE invoice_number = 'INV-2025-001';
```

---

### **Q6: هل يمكنني تعديل النسب العامة؟**
**A:** نعم! لكن **يُنصح به للمدير فقط**:
```sql
UPDATE employee_percentage_config
SET percentage = 20.00
WHERE role_name = 'follow_up';
```
⚠️ **تحذير:** سيؤثر على جميع الحسابات المستقبلية!

---

## 📈 التقارير المتقدمة

### **تقرير 1: أعلى الموظفين ربحاً**
```sql
SELECT
  u.full_name,
  SUM(es.calculated_salary) AS total_earnings,
  COUNT(DISTINCT es.client_id) AS total_clients
FROM employee_salaries es
JOIN users u ON u.id = es.employee_id
WHERE es.year = 2025
AND es.status IN ('approved', 'paid')
GROUP BY u.full_name
ORDER BY total_earnings DESC
LIMIT 10;
```

---

### **تقرير 2: تحليل المصاريف حسب الفئة**
```sql
SELECT
  expense_category,
  COUNT(*) AS total_count,
  SUM(amount) AS total_amount,
  AVG(amount) AS avg_amount,
  MAX(amount) AS max_amount
FROM company_expenses
WHERE EXTRACT(YEAR FROM expense_date) = 2025
AND status != 'cancelled'
GROUP BY expense_category
ORDER BY total_amount DESC;
```

---

### **تقرير 3: نسبة الربح الشهرية (Profit Margin %)**
```sql
SELECT
  TO_CHAR(month, 'YYYY-MM') AS month,
  total_revenue,
  (total_revenue * 0.50) AS estimated_expenses,  -- تقدير 50% مصاريف
  (total_revenue * 0.50) AS estimated_profit,
  ((total_revenue * 0.50) / total_revenue * 100) AS profit_margin
FROM monthly_revenue_report
WHERE year = 2025
ORDER BY month DESC;
```

---

## 🎯 الخلاصة

### ✅ ما تم إنجازه:

1. ✅ **4 جداول جديدة** (company_expenses, employee_percentage_config, client_team_assignments, employee_salaries)
2. ✅ **نظام مرتبات تلقائي** بالنسب المئوية (8%, 18%, 10%, إلخ)
3. ✅ **3 Views للتقارير** (monthly_revenue, monthly_expenses, monthly_salary)
4. ✅ **Function شاملة** (get_comprehensive_financial_report)
5. ✅ **Trigger تلقائي** لحساب المرتبات عند الدفع
6. ✅ **RLS Policies** لحماية البيانات
7. ✅ **ربط الأنظمة** (Accounts ← Expenses)

---

### 🎉 النظام جاهز للاستخدام!

**الخطوات التالية:**
1. تطبيق Migration: `040_unified_financial_system.sql`
2. تعيين الفرق للعملاء: `client_team_assignments`
3. إنشاء فواتير ودفعها
4. مشاهدة المرتبات تُحسب تلقائياً! 🎊

---

**تاريخ الإنشاء:** 19 نوفمبر 2025
**الإصدار:** 1.0.0
**الحالة:** جاهز للإنتاج ✅
