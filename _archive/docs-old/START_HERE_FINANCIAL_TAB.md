# 📊 دليل تفعيل قسم المالية - Financial Tab

## ✅ ما تم إنجازه

تم تطوير قسم المالية الكامل داخل **النظام المالي الشامل** مع:

### 1. Dashboard المالي 💰
- **بطاقة الإيرادات**: تعرض إجمالي الفواتير المعتمدة
- **بطاقة المصروفات**: تعرض إجمالي المصروفات المسجلة
- **بطاقة صافي الربح**: الفرق بين الإيرادات والمصروفات
- **بطاقة نسبة الربح**: هامش الربح الإجمالي كنسبة مئوية

### 2. جدول المصروفات 📋
- عرض جميع المصروفات مع:
  - التاريخ
  - الفئة (رواتب، إيجار، مرافق، تسويق، برمجيات، معدات، سفر، مكتب، صيانة، أخرى)
  - الوصف والملاحظات
  - المبلغ والعملة
  - من أضاف المصروف

### 3. نموذج إضافة مصروف ➕
- زر "إضافة مصروف" في أعلى جدول المصروفات
- نموذج كامل يحتوي على:
  - تاريخ المصروف
  - الفئة (10 فئات مختلفة)
  - المبلغ
  - العملة (USD, EUR, EGP, SAR)
  - الوصف
  - ملاحظات إضافية (اختياري)
  - رفع مرفق (اختياري)

---

## 🚀 خطوات التفعيل

### الخطوة 1: تشغيل SQL على Supabase

يجب تشغيل ملفين SQL على قاعدة البيانات بالترتيب:

#### أ) الملف الأول: إنشاء جدول المصروفات
افتح [Supabase SQL Editor](https://supabase.com/dashboard/project/_/sql) وقم بتشغيل محتوى الملف:
```
CREATE_EXPENSES_TABLE.sql
```

**⚠️ ملاحظة مهمة**: إذا واجهت خطأ في الـ VIEW، انتقل للخطوة التالية.

#### ب) الملف الثاني: إصلاح financial_summary VIEW
إذا حصلت على خطأ في الـ VIEW، قم بتشغيل محتوى الملف:
```
FIX_FINANCIAL_SUMMARY_VIEW.sql
```

هذا الملف يقوم بـ:
- حذف الـ VIEW القديم
- إنشاء VIEW جديد بـ type casting صحيح
- إصلاح أخطاء PostgreSQL

---

### الخطوة 2: إنشاء Storage Bucket للمرفقات

1. اذهب إلى [Supabase Storage](https://supabase.com/dashboard/project/_/storage/buckets)
2. انقر على **"New bucket"**
3. أدخل الاسم: `expenses`
4. **اجعل الـ bucket خاص** (Private)
5. انقر على **"Create bucket"**

#### إعداد RLS Policies للـ Storage:
بعد إنشاء الـ bucket، قم بإضافة Policies:

```sql
-- السماح للمسؤولين بالرفع
CREATE POLICY "Admins can upload expense attachments"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'expenses' AND
  auth.uid() IN (
    SELECT uid FROM users WHERE role = 'admin'
  )
);

-- السماح للمسؤولين بالعرض
CREATE POLICY "Admins can view expense attachments"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'expenses' AND
  auth.uid() IN (
    SELECT uid FROM users WHERE role = 'admin'
  )
);

-- السماح للمسؤولين بالحذف
CREATE POLICY "Admins can delete expense attachments"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'expenses' AND
  auth.uid() IN (
    SELECT uid FROM users WHERE role = 'admin'
  )
);
```

---

### الخطوة 3: اختبار النظام

1. سجل الدخول كـ **Admin**
2. اذهب إلى **النظام المالي الشامل**
3. انقر على Tab **"المالية"**
4. يجب أن تشاهد:
   - 4 بطاقات تعرض الإيرادات، المصروفات، صافي الربح، ونسبة الربح
   - رسالة "لا توجد مصروفات" مع زر "إضافة أول مصروف"

5. **اختبر إضافة مصروف**:
   - انقر على "إضافة مصروف"
   - املأ البيانات المطلوبة
   - (اختياري) ارفع مرفق
   - انقر على "إضافة المصروف"

6. **تأكد من التحديث التلقائي**:
   - بعد إضافة المصروف، يجب أن تتحدث البطاقات تلقائياً
   - يجب أن يظهر المصروف في الجدول

---

## 📁 الملفات التي تم تعديلها/إنشاؤها

### ملفات تم تعديلها:
1. `/src/app/(app)/financial-system/page.tsx`
   - أضفنا جلب البيانات المالية من `financial_summary` VIEW
   - أضفنا جلب المصروفات من `expenses_with_user` VIEW

2. `/src/components/financial/financial-system-page.tsx`
   - أضفنا 4 بطاقات للملخص المالي
   - أضفنا جدول المصروفات الكامل
   - أضفنا زر "إضافة مصروف"

### ملفات تم إنشاؤها:
1. `/src/components/financial/add-expense-dialog.tsx`
   - نموذج كامل لإضافة مصروف جديد
   - يدعم رفع المرفقات
   - Validation كامل

2. `CREATE_EXPENSES_TABLE.sql`
   - SQL لإنشاء جدول المصروفات
   - Views للبيانات المالية
   - RLS Policies

3. `FIX_FINANCIAL_SUMMARY_VIEW.sql`
   - إصلاح أخطاء الـ VIEW

4. `START_HERE_FINANCIAL_TAB.md` (هذا الملف)
   - دليل كامل للتفعيل

---

## 🎯 المميزات

### ✅ Dashboard شامل
- عرض الإيرادات من الفواتير المعتمدة فقط
- عرض المصروفات من جدول المصروفات
- حساب صافي الربح تلقائياً
- حساب نسبة الربح كنسبة مئوية

### ✅ إدارة المصروفات
- 10 فئات مختلفة للمصروفات
- دعم 4 عملات (USD, EUR, EGP, SAR)
- رفع مرفقات اختياري
- تتبع من أضاف كل مصروف

### ✅ أمان
- RLS Policies: Admin فقط يمكنه:
  - عرض المصروفات
  - إضافة مصروفات
  - تعديل/حذف المصروفات
- تتبع كامل لمن أضاف كل مصروف ومتى

### ✅ واجهة مستخدم
- تصميم responsive للجوال
- Dark mode و Light mode
- رسائل نجاح/خطأ واضحة
- تحديث تلقائي بعد الإضافة

---

## 🔍 استعلامات مفيدة

### عرض الملخص المالي:
```sql
SELECT * FROM financial_summary;
```

### عرض جميع المصروفات:
```sql
SELECT * FROM expenses_with_user
ORDER BY expense_date DESC;
```

### عرض المصروفات لفئة معينة:
```sql
SELECT * FROM expenses_with_user
WHERE category = 'salaries'
ORDER BY expense_date DESC;
```

### حساب المصروفات الشهرية:
```sql
SELECT
  DATE_TRUNC('month', expense_date) AS month,
  category,
  SUM(amount) AS total,
  COUNT(*) AS count
FROM expenses
WHERE currency = 'USD'
GROUP BY month, category
ORDER BY month DESC, total DESC;
```

---

## 🐛 استكشاف الأخطاء

### 1. خطأ "operator does not exist: text = uuid"
**الحل**: قم بتشغيل `FIX_FINANCIAL_SUMMARY_VIEW.sql`

### 2. البطاقات تعرض $0.00
**السبب**: لا توجد فواتير معتمدة أو مصروفات مسجلة
**الحل**: قم بإضافة فواتير واعتمادها، أو أضف مصروفات

### 3. خطأ عند رفع المرفق
**الأسباب المحتملة**:
- لم يتم إنشاء bucket "expenses"
- RLS Policies غير مضبوطة بشكل صحيح
**الحل**: راجع الخطوة 2 أعلاه

### 4. لا يمكن رؤية المصروفات
**السبب**: المستخدم ليس Admin
**الحل**: تأكد من أن role المستخدم = 'admin' في جدول users

---

## 📞 الدعم

إذا واجهت أي مشكلة:
1. تحقق من Console في المتصفح (F12)
2. تحقق من Supabase Logs
3. تأكد من تشغيل جميع الـ SQL بنجاح
4. تأكد من إنشاء Storage Bucket

---

## 🎉 تهانينا!

الآن لديك نظام مالي كامل يتضمن:
- ✅ Dashboard الإيرادات والمصروفات
- ✅ حساب صافي الربح تلقائياً
- ✅ إدارة المصروفات بالكامل
- ✅ تقارير مالية شاملة

**استمتع بتتبع أموالك بكفاءة!** 💰📊
