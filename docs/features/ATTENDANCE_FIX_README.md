# إصلاح نظام الحضور - دليل كامل

## المشاكل التي تم إصلاحها ✅

### 1. مشكلة أسماء الأعمدة في قاعدة البيانات
**المشكلة:**
- الكود كان يستخدم `full_name` و `avatar_url`
- لكن قاعدة البيانات تحتوي على `name` و `photo_url`

**الملفات المصلحة:**
- [x] `src/app/(app)/attendance/page.tsx` - تغيير select statement
- [x] `src/lib/types.ts` - إضافة `vacation_balance` و `sick_leave_balance`
- [x] `src/lib/attendance-utils.ts` - تغيير جميع `full_name` إلى `name`
- [x] `src/components/attendance/manager-dashboard.tsx`
- [x] `src/components/attendance/leave-approval.tsx`
- [x] `src/components/attendance/team-overview.tsx`
- [x] `src/components/attendance/attendance-management.tsx`
- [x] `src/components/attendance/employee-dashboard.tsx`

---

### 2. مشكلة `undefined` في `useSupabaseQuery`
**المشكلة:**
- `useSupabaseQuery` كان يتم تنفيذه قبل تحميل `currentUser`
- هذا يؤدي إلى إرسال `undefined` كقيمة لـ `user_id`

**الحل:**
إضافة `enabled: !!currentUser` لمنع تنفيذ الاستعلام قبل تحميل المستخدم

**الملفات المصلحة:**
- [x] `src/app/(app)/attendance/page.tsx:71`
- [x] `src/components/attendance/employee-dashboard.tsx:71`

---

### 3. مشكلة استخدام `id` بدلاً من `uid`
**المشكلة الكبرى:**
- جدول `users` يحتوي على عمودين: `id` (UUID للجدول) و `uid` (UUID من Auth)
- الكود كان يبحث باستخدام `.eq('id', authUser.id)` ❌
- الصحيح هو `.eq('uid', authUser.id)` ✅

**الملفات المصلحة:**
- [x] `src/app/(app)/attendance/page.tsx:54`
- [x] `src/app/(app)/profile/page.tsx:61`

**ملاحظة:** صفحات `courses` و `chat` كانت تستخدم `uid` بشكل صحيح من البداية ✅

---

### 4. مشكلة RLS Policies ⚠️ **يحتاج تطبيق يدوي**
**المشكلة:**
- الـ RLS policies تقارن `user_id = auth.uid()` مباشرة
- لكن `user_id` في `attendance` = `id` من `users` (ليس `uid`)
- هذا يمنع المستخدمين من رؤية سجلاتهم

**الحل:**
استخدام subquery للحصول على الـ `id` الصحيح:
```sql
user_id IN (SELECT id FROM users WHERE uid = auth.uid())
```

**الملف المطلوب تنفيذه:**
📄 **`FIX_ATTENDANCE_RLS_POLICIES.sql`** - يجب تنفيذه في Supabase SQL Editor

---

## خطوات التطبيق

### ✅ تم التطبيق تلقائياً
1. إصلاح أسماء الأعمدة في جميع الملفات
2. إضافة `enabled` للـ queries
3. تغيير `id` إلى `uid` في جميع استعلامات المصادقة

### ⚠️ يحتاج تطبيق يدوي
1. **افتح Supabase Dashboard**
2. **اذهب إلى SQL Editor**
3. **انسخ محتوى ملف `FIX_ATTENDANCE_RLS_POLICIES.sql`**
4. **الصق المحتوى وشغله**

---

## التحقق من النجاح

بعد تطبيق جميع الإصلاحات:

1. **افتح صفحة الحضور:** `/attendance`
2. **يجب أن تظهر الصفحة بدون أخطاء في الكونسول**
3. **يجب أن يتمكن الموظفون من:**
   - ✅ رؤية بياناتهم
   - ✅ تسجيل الحضور
   - ✅ تسجيل الانصراف
   - ✅ طلب إجازة

4. **يجب أن يتمكن المدراء من:**
   - ✅ رؤية جميع سجلات الموظفين
   - ✅ الموافقة/رفض طلبات الإجازات
   - ✅ رؤية التقارير

---

## ملاحظات مهمة

### بنية قاعدة البيانات
- `users.id` = UUID فريد للسجل في قاعدة البيانات
- `users.uid` = UUID من نظام المصادقة (`auth.users.id`)
- `attendance.user_id` = يشير إلى `users.id` (وليس `users.uid`)

### أفضل الممارسات
عند إنشاء مستخدم جديد:
```typescript
// 1. إنشاء حساب مصادقة
const { data: authData } = await supabase.auth.admin.createUser({...});

// 2. إنشاء سجل في users table
await supabase.from('users').insert({
  uid: authData.user.id,  // ✅ حفظ auth UID
  name: '...',
  email: '...',
  // ... باقي البيانات
});
```

عند جلب بيانات المستخدم الحالي:
```typescript
const { data: { user: authUser } } = await supabase.auth.getUser();
const { data } = await supabase
  .from('users')
  .select('*')
  .eq('uid', authUser.id)  // ✅ استخدام uid
  .single();
```

---

## الملفات المهمة

- 📄 `FIX_ATTENDANCE_RLS_POLICIES.sql` - **يجب تنفيذه يدوياً**
- 📄 `COMPLETE_ATTENDANCE_INSTALLATION.sql` - السكريبت الأصلي
- 📄 `ATTENDANCE_FIX_README.md` - هذا الملف

---

## الدعم
إذا واجهت أي مشاكل:
1. افحص الكونسول في المتصفح للأخطاء
2. تأكد من تنفيذ ملف `FIX_ATTENDANCE_RLS_POLICIES.sql`
3. تأكد من أن جميع المستخدمين لديهم `uid` صحيح في جدول `users`
