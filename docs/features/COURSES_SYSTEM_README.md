# 🎓 نظام إدارة الكورسات التدريبية - دليل شامل

## 📋 نظرة عامة

نظام كامل ومتطور لإدارة الكورسات التدريبية للموظفين، مصمم بنفس مستوى الجودة والاحترافية لقسم الحسابات (Accounts).

---

## ✨ المميزات الرئيسية

### 🎯 للموظفين
- ✅ عرض جميع الكورسات المتاحة
- ✅ تسجيل البدء في الكورس (يسجل التاريخ والوقت)
- ✅ إنهاء الكورس (يحسب الساعات المستغرقة تلقائياً)
- ✅ تتبع حالة الكورسات الخاصة بهم
- ✅ عرض إحصائيات الكورسات

### 👨‍💼 للمديرين
- ✅ إضافة/تعديل/حذف الكورسات
- ✅ تحميل صور الكورسات
- ✅ تحديد نوع الكورس (مدفوع/مجاني)
- ✅ ربط الكورسات بالأقسام
- ✅ تحديد المستوى (مبتدئ، متوسط، متقدم)
- ✅ استلام إشعارات عند إنهاء الموظف للكورس
- ✅ عرض إحصائيات شاملة

---

## 🗄️ بنية قاعدة البيانات

### 📊 جدول الكورسات (courses)

```sql
CREATE TABLE courses (
  id UUID PRIMARY KEY,
  course_image_url TEXT,              -- صورة الكورس
  course_name TEXT NOT NULL,          -- اسم الكورس
  course_link TEXT NOT NULL,          -- رابط الكورس
  course_type TEXT,                   -- نوع الكورس (Paid/Free)
  department TEXT,                    -- القسم المستهدف
  course_price NUMERIC,               -- سعر الكورس
  subscription_duration TEXT,         -- مدة الاشتراك
  total_duration TEXT,                -- المدة الإجمالية
  level TEXT,                         -- المستوى (beginner/intermediate/advanced)
  category TEXT,                      -- الفئة (تسويق، تصميم، إلخ)
  notes TEXT,                         -- ملاحظات
  created_by UUID,                    -- المنشئ
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);
```

### 👥 جدول تسجيل الموظفين (course_enrollments)

```sql
CREATE TABLE course_enrollments (
  id UUID PRIMARY KEY,
  course_id UUID REFERENCES courses(id),
  user_id UUID REFERENCES users(id),
  enrolled_at TIMESTAMPTZ,            -- تاريخ التسجيل
  started_at TIMESTAMPTZ,             -- تاريخ البدء
  completed_at TIMESTAMPTZ,           -- تاريخ الإنهاء
  status TEXT,                        -- الحالة (enrolled/started/completed)
  total_hours NUMERIC,                -- إجمالي الساعات المستغرقة
  notes TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);
```

---

## 🔐 الصلاحيات (RLS Policies)

### الكورسات (courses)
- ✅ **القراءة**: جميع المستخدمين المسجلين
- ✅ **الإضافة**: المديرون فقط
- ✅ **التعديل**: المديرون فقط
- ✅ **الحذف**: المديرون فقط

### التسجيلات (course_enrollments)
- ✅ **القراءة**: جميع المستخدمين
- ✅ **الإضافة**: الموظف نفسه (لتسجيل نفسه)
- ✅ **التعديل**: الموظف نفسه (لتحديث حالته)
- ✅ **التعديل الكامل**: المديرون
- ✅ **الحذف**: المديرون فقط

---

## 🎨 التصميم والواجهة

### 🎯 الألوان المستخدمة
- **Indigo/Purple Gradient**: الهيدر والأزرار الرئيسية
- **Green**: زر "ابدأ الكورس"
- **Blue/Cyan**: زر "أنهيت الكورس"
- **Emerald**: إحصائيات الكورسات المدفوعة
- **Amber**: التكلفة الإجمالية
- **Cyan**: ساعات التدريب

### 📱 العرض
- **Grid View**: عرض بطاقات (Cards) - الافتراضي
- **List View**: عرض جدولي (Table)

### 🔍 الفلاتر
- البحث بالاسم/القسم/الفئة
- تصفية حسب القسم
- تصفية حسب نوع الكورس (مدفوع/مجاني)

---

## 📊 الإحصائيات

### بطاقات الإحصائيات (Statistics Cards)
1. **إجمالي الكورسات**: عدد جميع الكورسات المتاحة
2. **كورسات مدفوعة**: عدد ونسبة الكورسات المدفوعة
3. **كورسات مجانية**: عدد ونسبة الكورسات المجانية
4. **التكلفة الإجمالية**: مجموع تكلفة جميع الكورسات
5. **ساعات التدريب**: إجمالي الساعات المستهلكة في التدريب

---

## ⚙️ آلية العمل

### 🎬 بدء الكورس
1. الموظف يضغط زر "ابدأ الكورس"
2. يتم تسجيل:
   - `started_at`: التاريخ والوقت الحالي
   - `status`: يتحول إلى "started"
3. الزر يختفي ويظهر زر "أنهيت الكورس"

### ✅ إنهاء الكورس
1. الموظف يضغط زر "أنهيت الكورس"
2. يتم تسجيل:
   - `completed_at`: التاريخ والوقت الحالي
   - `status`: يتحول إلى "completed"
3. يتم حساب `total_hours` تلقائياً:
   ```javascript
   total_hours = (completed_at - started_at) / 3600
   ```
4. الزر يختفي ويظهر بدج "مكتمل" مع الساعات المستغرقة

### 🔔 الإشعارات
عند إنهاء الكورس، يتم إرسال إشعار تلقائي لجميع المديرين:
```
العنوان: "إنهاء كورس تدريبي"
الرسالة: "[اسم الموظف] أنهى كورس '[اسم الكورس]' في [X.X] ساعة"
```

---

## 🚀 التثبيت والإعداد

### الخطوة 1: تطبيق Migration على Supabase

#### الطريقة الأولى: باستخدام السكريبت (موصى به)

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co \
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key" \
node apply-courses-migration.js
```

#### الطريقة الثانية: يدوياً عبر Supabase Dashboard

1. افتح Supabase Dashboard
2. اذهب إلى **SQL Editor**
3. انسخ محتويات ملف `supabase/migrations/030_courses_system.sql`
4. الصق في SQL Editor
5. اضغط **Run**

### الخطوة 2: التحقق من التثبيت

تأكد من إنشاء:
- ✅ جدول `courses`
- ✅ جدول `course_enrollments`
- ✅ Storage bucket: `course_images`
- ✅ Functions: `calculate_course_hours`، `notify_admin_course_completion`
- ✅ Triggers: للحسابات التلقائية والإشعارات

---

## 📝 الاستخدام

### للموظفين

1. **عرض الكورسات**
   - اذهب إلى `/courses`
   - ستظهر جميع الكورسات المتاحة

2. **بدء كورس**
   - اضغط زر "ابدأ الكورس" 🟢
   - سيتم تسجيل وقت البدء تلقائياً

3. **إنهاء كورس**
   - بعد الانتهاء، اضغط زر "أنهيت الكورس" 🔵
   - سيتم حساب الساعات المستغرقة تلقائياً
   - سيتم إرسال إشعار للمدير

### للمديرين

1. **إضافة كورس جديد**
   ```
   - اضغط "إضافة كورس جديد"
   - املأ البيانات:
     ✓ صورة الكورس (اختياري)
     ✓ اسم الكورس
     ✓ رابط الكورس
     ✓ نوع الكورس (مدفوع/مجاني)
     ✓ القسم المستهدف
     ✓ المستوى (مبتدئ/متوسط/متقدم)
     ✓ المدة الإجمالية
     ✓ الفئة
     ✓ السعر (إذا كان مدفوعاً)
     ✓ مدة الاشتراك
     ✓ ملاحظات
   - احفظ
   ```

2. **تعديل كورس**
   ```
   - في بطاقة الكورس، اضغط القائمة (⋯)
   - اختر "تعديل"
   - عدل البيانات المطلوبة
   - احفظ
   ```

3. **حذف كورس**
   ```
   - في بطاقة الكورس، اضغط القائمة (⋯)
   - اختر "حذف"
   - أكد الحذف
   ```

---

## 🔧 الدوال المهمة (Functions)

### 1. حساب الساعات المستغرقة
```sql
CREATE FUNCTION calculate_course_hours(
  p_started_at TIMESTAMPTZ,
  p_completed_at TIMESTAMPTZ
) RETURNS NUMERIC
```
تحسب الفرق بين وقت البدء والإنهاء بالساعات.

### 2. إرسال إشعار للمدير
```sql
CREATE FUNCTION notify_admin_course_completion()
RETURNS TRIGGER
```
يتم تشغيله تلقائياً عند إنهاء الكورس لإرسال إشعار.

### 3. تحديث الساعات تلقائياً
```sql
CREATE FUNCTION update_course_enrollment_hours()
RETURNS TRIGGER
```
يحدث الساعات المستغرقة تلقائياً عند الإنهاء.

---

## 📂 هيكل الملفات

```
studio/
├── supabase/
│   └── migrations/
│       └── 030_courses_system.sql          # Migration الكورسات
├── src/
│   └── app/
│       └── (app)/
│           └── courses/
│               └── page.tsx                # صفحة الكورسات الرئيسية
├── apply-courses-migration.js              # سكريبت التطبيق
└── COURSES_SYSTEM_README.md               # هذا الملف
```

---

## 🎯 أمثلة على الاستخدام

### مثال 1: إضافة كورس تسويق رقمي
```
✓ اسم الكورس: "التسويق الرقمي المتقدم"
✓ الرابط: https://udemy.com/digital-marketing
✓ النوع: مدفوع
✓ القسم: Media Buyer
✓ المستوى: متقدم
✓ المدة: 20 ساعة
✓ الفئة: تسويق
✓ السعر: 150$
✓ مدة الاشتراك: سنوي
```

### مثال 2: موظف يبدأ كورس
```javascript
// عند الضغط على "ابدأ الكورس"
{
  course_id: "uuid-of-course",
  user_id: "uuid-of-employee",
  status: "started",
  started_at: "2025-11-17T10:30:00Z"
}
```

### مثال 3: موظف ينهي كورس
```javascript
// عند الضغط على "أنهيت الكورس"
{
  status: "completed",
  completed_at: "2025-11-20T15:45:00Z",
  total_hours: 75.25  // محسوبة تلقائياً
}

// إشعار للمدير
"أحمد محمد أنهى كورس 'التسويق الرقمي المتقدم' في 75.25 ساعة"
```

---

## 🔍 استعلامات SQL مفيدة

### 1. عرض جميع الكورسات المكتملة
```sql
SELECT
  c.course_name,
  u.name as employee_name,
  ce.total_hours,
  ce.completed_at
FROM course_enrollments ce
JOIN courses c ON ce.course_id = c.id
JOIN users u ON ce.user_id = u.id
WHERE ce.status = 'completed'
ORDER BY ce.completed_at DESC;
```

### 2. إحصائيات موظف معين
```sql
SELECT
  COUNT(*) FILTER (WHERE status = 'completed') as completed_courses,
  COUNT(*) FILTER (WHERE status = 'started') as ongoing_courses,
  SUM(total_hours) FILTER (WHERE status = 'completed') as total_training_hours
FROM course_enrollments
WHERE user_id = 'user-uuid';
```

### 3. أكثر الكورسات شعبية
```sql
SELECT
  c.course_name,
  COUNT(ce.id) as enrollments,
  COUNT(ce.id) FILTER (WHERE ce.status = 'completed') as completions
FROM courses c
LEFT JOIN course_enrollments ce ON c.id = ce.course_id
GROUP BY c.id, c.course_name
ORDER BY enrollments DESC
LIMIT 10;
```

---

## 🐛 استكشاف الأخطاء

### مشكلة: لا يظهر زر "إضافة كورس"
**الحل**: تأكد أن المستخدم له صلاحية `admin`

### مشكلة: لا يتم حساب الساعات
**الحل**: تأكد من تفعيل الـ triggers:
```sql
SELECT * FROM pg_trigger
WHERE tgname LIKE '%course%';
```

### مشكلة: لا تصل الإشعارات للمدير
**الحل**: تحقق من جدول notifications:
```sql
SELECT * FROM notifications
WHERE type = 'system'
ORDER BY created_at DESC
LIMIT 10;
```

---

## 📈 الأداء والتحسينات

### Indexes المطبقة
```sql
- idx_courses_department
- idx_courses_course_type
- idx_courses_level
- idx_course_enrollments_course_id
- idx_course_enrollments_user_id
- idx_course_enrollments_status
```

### نصائح للأداء
1. استخدم pagination عند عرض قوائم طويلة
2. احذف الكورسات القديمة جداً
3. راقب حجم الصور المرفوعة (max 5MB)

---

## 🔄 التحديثات المستقبلية

### مقترحات للتطوير
- [ ] إضافة تقييمات للكورسات
- [ ] نظام شهادات عند الإنهاء
- [ ] تقارير تفصيلية لكل قسم
- [ ] مسارات تدريبية (Learning Paths)
- [ ] نظام مكافآت عند إنهاء عدد معين

---

## 📞 الدعم

للأسئلة أو المشاكل، يرجى:
1. مراجعة هذا الدليل
2. التحقق من logs في Supabase
3. فحص console في المتصفح

---

## 📄 الترخيص

هذا النظام جزء من مشروع XFuse Studio Management System.

---

**تم إنشاء هذا النظام بواسطة Claude Code 🤖**

آخر تحديث: 17 نوفمبر 2025
