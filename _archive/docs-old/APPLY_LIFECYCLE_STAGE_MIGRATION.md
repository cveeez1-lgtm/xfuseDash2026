# تطبيق Migration لإضافة Lifecycle Stage

## 📋 الخطوات المطلوبة

### 1️⃣ تطبيق الـ Migration على قاعدة البيانات

قم بنسخ محتوى الملف التالي وتنفيذه في Supabase SQL Editor:

**الملف:** `supabase/migrations/051_add_lifecycle_stage_fields.sql`

### 2️⃣ الخطوات:

1. افتح **Supabase Dashboard** → **SQL Editor**
2. انسخ **كامل** محتوى الملف `051_add_lifecycle_stage_fields.sql`
3. الصق المحتوى في SQL Editor
4. اضغط **Run** لتنفيذ الـ Migration

### 3️⃣ التحقق من نجاح الـ Migration

بعد التنفيذ، تحقق من أن الجداول تحتوي على الحقول الجديدة:

```sql
-- تحقق من الحقول الجديدة في جدول clients
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'clients'
AND column_name IN ('lifecycle_stage', 'rejection_reason', 'next_follow_up_date', 'last_follow_up_at');
```

يجب أن تظهر النتائج التالية:
- `lifecycle_stage` - TEXT - YES
- `rejection_reason` - TEXT - YES
- `next_follow_up_date` - timestamp with time zone - YES
- `last_follow_up_at` - timestamp with time zone - YES

---

## ✅ ما تم تطويره

### 1. قاعدة البيانات
- ✅ إضافة حقل `lifecycle_stage` (lead, follow_up, consultation, subscribed, rejected)
- ✅ إضافة حقل `rejection_reason` (سبب الرفض)
- ✅ إضافة حقل `next_follow_up_date` (موعد المتابعة القادم)
- ✅ إضافة حقل `last_follow_up_at` (آخر متابعة)
- ✅ إنشاء Indexes للأداء
- ✅ إنشاء Trigger تلقائي لتسجيل تغييرات lifecycle_stage في activity_log

### 2. Types (TypeScript)
- ✅ إضافة `LifecycleStage` type
- ✅ إضافة `InteractionType` type
- ✅ تحديث `Client` interface بالحقول الجديدة
- ✅ تحديث `ActivityLogEntry` interface

### 3. المكونات (Components)

#### [LifecycleStageControl](src/components/clients/details/lifecycle-stage-control.tsx)
- ✅ Badge ملون يعرض مرحلة العميل الحالية
- ✅ Dropdown لتغيير المرحلة (admin, moderator, pr فقط)
- ✅ Dialog تأكيد عند اختيار "مرفوض" لإدخال السبب
- ✅ تسجيل تلقائي في activity_log

#### [ActivityTimeline](src/components/clients/details/activity-timeline.tsx)
- ✅ عرض activity_log في Timeline مرئي
- ✅ أيقونات مختلفة لكل نوع تفاعل
- ✅ Badges ملونة للنتائج (outcome)
- ✅ ترتيب حسب التاريخ (الأحدث أولاً)

#### [AddInteractionForm](src/components/clients/details/add-interaction-form.tsx)
- ✅ نموذج قابل للتوسع/الطي
- ✅ اختيار نوع التفاعل (مكالمة، واتساب، زيارة، اجتماع، بريد)
- ✅ كتابة ملخص التفاعل
- ✅ اختيار نتيجة التفاعل (مهتم، غير مهتم، يحتاج عرض سعر، إلخ)
- ✅ تحديث تلقائي لـ `last_follow_up_at`

#### [PRSection (محدث بالكامل)](src/components/clients/details/pr-section.tsx)
- ✅ بطاقة معلومات المتابعة (آخر متابعة + القادمة)
- ✅ إحصائيات التفاعلات
- ✅ تكامل مع ActivityTimeline و AddInteractionForm

### 4. صفحة تفاصيل العميل
- ✅ إضافة LifecycleStageControl في Header
- ✅ إضافة Tab جديد "المتابعة" (Follow-up)
- ✅ التكامل الكامل مع PRSection الجديد

---

## 🎨 الميزات الجديدة

### للمستخدمين (admin, moderator, pr):
1. **تتبع دورة حياة العميل** من Lead إلى Subscribed
2. **تسجيل جميع التفاعلات** مع العميل في مكان واحد
3. **تتبع مواعيد المتابعة** بوضوح
4. **إحصائيات فورية** عن نشاط العميل

### للنظام:
1. **تسجيل تلقائي** لتغييرات المرحلة
2. **Trigger ذكي** يضيف سجل في activity_log عند تغيير lifecycle_stage
3. **Indexes للأداء** على الحقول المهمة

---

## 🔒 الصلاحيات

| الميزة | admin | moderator | pr | غيرهم |
|--------|-------|-----------|-----|-------|
| تغيير lifecycle_stage | ✅ | ✅ | ✅ | ❌ |
| إضافة تفاعل | ✅ | ✅ | ✅ | ❌ |
| عرض Timeline | ✅ | ✅ | ✅ | ✅ |

---

## 🚀 الخطوات التالية

1. ✅ تطبيق الـ Migration على قاعدة البيانات
2. ✅ اختبار إضافة تفاعل جديد
3. ✅ اختبار تغيير lifecycle_stage
4. ✅ التحقق من ظهور السجلات في Timeline

---

## 📝 ملاحظات مهمة

- الـ **Trigger** سيعمل تلقائيًا عند تغيير `lifecycle_stage`
- **لا تحتاج** لإضافة كود يدوي لتسجيل التغيير في activity_log
- **التحقق من القيم:** عند اختيار "rejected" يجب إدخال `rejection_reason`

---

## 🐛 استكشاف الأخطاء

### إذا لم يظهر Badge المرحلة:
- تحقق من أن الـ Migration تم تطبيقه بنجاح
- تحقق من أن `lifecycle_stage` موجود في الـ Client data

### إذا لم يعمل التسجيل التلقائي:
- تحقق من أن الـ Trigger تم إنشاؤه بنجاح:
```sql
SELECT * FROM pg_trigger WHERE tgname = 'trigger_log_lifecycle_stage_change';
```

---

تم التطوير بنجاح! 🎉
