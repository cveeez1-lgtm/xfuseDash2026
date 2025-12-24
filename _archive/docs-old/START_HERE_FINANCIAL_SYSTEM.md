# 🚀 ابدأ من هنا - النظام المالي الموحد
## دليل التشغيل السريع

---

## ⚡ خطوات التفعيل (5 دقائق)

### **الخطوة 1️⃣: تطبيق Migration** (دقيقة واحدة)

1. افتح **Supabase Dashboard**
2. اذهب إلى **SQL Editor**
3. انسخ محتوى الملف: `supabase/migrations/040_unified_financial_system.sql`
4. الصق واضغط **Run** ▶️
5. انتظر رسالة "Success" ✅

---

### **الخطوة 2️⃣: التحقق من النجاح** (30 ثانية)

شغّل هذا الكود:

```sql
-- تحقق من الجداول الجديدة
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

**يجب أن ترى 4 جداول** ✅

---

### **الخطوة 3️⃣: تحقق من النسب** (30 ثانية)

```sql
SELECT role_name_ar AS "الدور", percentage AS "النسبة %"
FROM employee_percentage_config
ORDER BY percentage DESC;
```

**النتيجة المتوقعة:**
```
المدير              → 40%
قسم المتابعة        → 18%
الماركت ريسرش      → 10%
المودريتور          → 8%
كاتب المحتوى        → 8%
الكريتف             → 8%
المصمم              → 8%
─────────────────────────
المجموع             → 100%
```

---

## 🎯 كيفية الاستخدام (خطوة بخطوة)

### **السيناريو الكامل:**

```
1. إضافة مصروف عام (إيجار)
   ↓
2. تعيين فريق لعميل جديد
   ↓
3. إنشاء فاتورة للعميل
   ↓
4. تسجيل الدفعة
   ↓
5. النظام يحسب المرتبات تلقائياً! 🎉
   ↓
6. المدير يوافق على المرتبات
   ↓
7. استخراج تقرير مالي شامل
```

---

### **1️⃣ إضافة مصروف (مثال: إيجار المكتب)**

```sql
INSERT INTO company_expenses (
  expense_name,
  expense_category,
  amount,
  currency,
  is_recurring,
  recurring_frequency,
  expense_date,
  status,
  created_by
) VALUES (
  'إيجار المكتب - نوفمبر 2025',
  'rent',
  5000.00,
  'USD',
  true,
  'monthly',
  '2025-11-01',
  'paid',
  auth.uid()
);
```

---

### **2️⃣ تعيين فريق لعميل**

```sql
-- افترض أن لدينا:
-- العميل: شركة ABC (UUID: abc-uuid)
-- الموظفين:
--   - أحمد (ahmed-uuid) → المودريتور
--   - فاطمة (fatma-uuid) → المتابعة
--   - علي (ali-uuid) → كاتب المحتوى
--   - سارة (sara-uuid) → الكريتف
--   - محمد (mohamed-uuid) → المصمم
--   - نور (noor-uuid) → الماركت ريسرش
--   - المدير (manager-uuid) → المدير

INSERT INTO client_team_assignments (client_id, employee_id, role, is_active)
VALUES
('abc-uuid', 'ahmed-uuid', 'moderator', true),
('abc-uuid', 'fatma-uuid', 'follow_up', true),
('abc-uuid', 'ali-uuid', 'content_writer', true),
('abc-uuid', 'sara-uuid', 'creative', true),
('abc-uuid', 'mohamed-uuid', 'designer', true),
('abc-uuid', 'noor-uuid', 'market_research', true),
('abc-uuid', 'manager-uuid', 'manager', true);
```

---

### **3️⃣ إنشاء فاتورة**

```sql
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
  'abc-uuid',
  'INV-2025-001',
  '2025-11-19',
  '2025-12-19',
  10000.00,
  0.00,
  'pending',
  'USD',
  auth.uid()
);
```

---

### **4️⃣ تسجيل الدفعة (وهنا السحر يحدث! ✨)**

```sql
-- تحديث الفاتورة لتصبح مدفوعة
UPDATE client_invoices
SET
  paid_amount = 10000.00,
  status = 'paid'
WHERE invoice_number = 'INV-2025-001';
```

**🎉 الآن:**
- ✅ Trigger يشتغل تلقائياً
- ✅ يحسب مرتب كل موظف في الفريق
- ✅ يدخل النتائج في `employee_salaries`

---

### **5️⃣ مشاهدة المرتبات المحسوبة**

```sql
SELECT
  u.full_name AS "الموظف",
  es.role AS "الدور",
  es.percentage_used AS "النسبة %",
  es.calculated_salary AS "المرتب المحسوب",
  es.status AS "الحالة"
FROM employee_salaries es
JOIN users u ON u.id = es.employee_id
WHERE es.invoice_id = (
  SELECT id FROM client_invoices
  WHERE invoice_number = 'INV-2025-001'
)
ORDER BY es.calculated_salary DESC;
```

**النتيجة:**
| الموظف | الدور | النسبة % | المرتب المحسوب | الحالة |
|--------|------|----------|-----------------|--------|
| المدير | manager | 40.00 | $4,000 | pending |
| فاطمة | follow_up | 18.00 | $1,800 | pending |
| نور | market_research | 10.00 | $1,000 | pending |
| أحمد | moderator | 8.00 | $800 | pending |
| علي | content_writer | 8.00 | $800 | pending |
| سارة | creative | 8.00 | $800 | pending |
| محمد | designer | 8.00 | $800 | pending |
| **المجموع** | | **100%** | **$10,000** | |

---

### **6️⃣ الموافقة على المرتبات (المدير فقط)**

```sql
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

### **7️⃣ استخراج تقرير مالي شامل**

```sql
SELECT
  description AS "البند",
  TO_CHAR(amount, 'FM$999,999,999.00') AS "المبلغ",
  TO_CHAR(percentage, 'FM990.00') || '%' AS "النسبة"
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

**النتيجة:**
| البند | المبلغ | النسبة |
|-------|--------|--------|
| إجمالي الإيرادات | $120,000.00 | 100.00% |
| المصاريف العامة | $10,000.00 | 8.33% |
| المرتبات | $60,000.00 | 50.00% |
| تكاليف الاشتراكات | $5,000.00 | 4.17% |
| **صافي الربح** | **$45,000.00** | **37.50%** |

---

## 📊 التقارير السريعة

### **تقرير 1: الإيرادات الشهرية**

```sql
SELECT
  TO_CHAR(month, 'Mon YYYY') AS "الشهر",
  total_invoices AS "عدد الفواتير",
  total_clients AS "عدد العملاء",
  TO_CHAR(total_paid, 'FM$999,999,999') AS "المدفوع"
FROM monthly_revenue_report
WHERE year = 2025
ORDER BY month DESC
LIMIT 6;
```

---

### **تقرير 2: المصاريف حسب الفئة**

```sql
SELECT
  expense_category AS "الفئة",
  COUNT(*) AS "العدد",
  TO_CHAR(SUM(amount), 'FM$999,999,999') AS "الإجمالي"
FROM company_expenses
WHERE EXTRACT(YEAR FROM expense_date) = 2025
AND status != 'cancelled'
GROUP BY expense_category
ORDER BY SUM(amount) DESC;
```

---

### **تقرير 3: أعلى الموظفين دخلاً**

```sql
SELECT
  u.full_name AS "الموظف",
  TO_CHAR(SUM(es.calculated_salary), 'FM$999,999,999') AS "إجمالي المرتبات",
  COUNT(DISTINCT es.client_id) AS "عدد العملاء"
FROM employee_salaries es
JOIN users u ON u.id = es.employee_id
WHERE es.year = 2025
AND es.status IN ('approved', 'paid')
GROUP BY u.full_name
ORDER BY SUM(es.calculated_salary) DESC
LIMIT 10;
```

---

## ❓ الأسئلة السريعة

### **س: كيف أغير نسبة موظف لعميل واحد فقط؟**
**ج:** استخدم `custom_percentage`:

```sql
-- فاطمة تاخد 25% بدل 18% لعميل ABC فقط
INSERT INTO client_team_assignments (
  client_id,
  employee_id,
  role,
  custom_percentage,
  is_active
) VALUES (
  'abc-uuid',
  'fatma-uuid',
  'follow_up',
  25.00,
  true
);
```

---

### **س: كيف أضيف مصروف متكرر (شهري)؟**
**ج:**

```sql
INSERT INTO company_expenses (
  expense_name,
  expense_category,
  amount,
  is_recurring,
  recurring_frequency,
  expense_date,
  status
) VALUES (
  'اشتراك Adobe Creative Cloud',
  'software',
  79.99,
  true,
  'monthly',
  '2025-11-01',
  'paid'
);
```

---

### **س: كيف أربط مصروف بحساب (account)؟**
**ج:**

```sql
INSERT INTO company_expenses (
  expense_name,
  expense_category,
  amount,
  account_id,  -- 👈 الربط هنا
  expense_date,
  status
) VALUES (
  'Google Workspace - November',
  'software',
  30.00,
  (SELECT id FROM accounts WHERE site_name = 'Google Workspace'),
  '2025-11-01',
  'paid'
);
```

---

### **س: المرتبات لم تُحسب تلقائياً؟**
**ج:** تحقق من:

1. ✅ الفاتورة مدفوعة بالكامل: `status = 'paid'`
2. ✅ الفريق مُعين للعميل: `client_team_assignments`
3. ✅ الفريق نشط: `is_active = true`

إذا كل شيء صح، شغّل يدوياً:
```sql
SELECT calculate_employee_salaries_on_payment()
FROM client_invoices
WHERE invoice_number = 'INV-2025-001';
```

---

## 🎉 ملخص سريع

### **ما تم إنجازه:**

✅ **4 جداول جديدة:**
1. `company_expenses` - المصاريف العامة (12 فئة)
2. `employee_percentage_config` - النسب (8%, 18%, 10%, إلخ)
3. `client_team_assignments` - تعيين الفريق
4. `employee_salaries` - المرتبات المحسوبة

✅ **3 تقارير (Views):**
1. `monthly_revenue_report` - الإيرادات الشهرية
2. `monthly_expenses_report` - المصاريف الشهرية
3. `monthly_salary_report` - المرتبات الشهرية

✅ **Function شاملة:**
- `get_comprehensive_financial_report()` - تقرير كامل (إيرادات - مصاريف = ربح)

✅ **نظام تلقائي:**
- حساب المرتبات عند دفع الفاتورة (Trigger + Function)

---

## 🚀 ابدأ الآن!

**الخطوات:**
1. طبق Migration: `040_unified_financial_system.sql` ✅
2. أضف مصاريف الشركة
3. عيّن الفرق للعملاء
4. أنشئ فواتير
5. سجّل الدفعات
6. شاهد المرتبات تُحسب لوحدها! 🎊

---

**لمزيد من التفاصيل:**
📚 اقرأ الدليل الكامل: [UNIFIED_FINANCIAL_SYSTEM_GUIDE.md](UNIFIED_FINANCIAL_SYSTEM_GUIDE.md)

---

**تاريخ الإنشاء:** 19 نوفمبر 2025
**الإصدار:** 1.0.0
**الحالة:** جاهز للإنتاج ✅
