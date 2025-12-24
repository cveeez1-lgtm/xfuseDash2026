# 🔧 إصلاح مشكلة عدم ظهور زر "إضافة كورس"

## ✅ تم إصلاح الكود!

### ما تم إصلاحه:

1. **توسيع صلاحيات الإدارة**
   - قبل: `role === 'admin'` فقط
   - بعد: `role === 'admin' || 'moderator' || 'team_leader'`

2. **تحسين جلب بيانات المستخدم**
   - استخدام `useEffect` بدلاً من `useSupabaseQuery`
   - البحث بـ `uid` بدلاً من `id`

---

## 🚀 الخطوات للاختبار:

### الخطوة 1: تطبيق Migration على Supabase

**افتح Supabase Dashboard**:
1. اذهب إلى: https://supabase.com/dashboard
2. اختر المشروع: `jpnilzwszqiubxhvqtjt`
3. SQL Editor

**انسخ والصق**:
1. افتح ملف: `supabase/migrations/030_courses_system.sql`
2. انسخ **كل** المحتوى
3. الصق في SQL Editor
4. اضغط **Run**

---

### الخطوة 2: تحقق من المستخدم الحالي

شغل هذا الأمر للتحقق من role الخاص بك:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://jpnilzwszqiubxhvqtjt.supabase.co \
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpwbmlsendzenFpdWJ4aHZxdGp0Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2Mjg1NjI1NywiZXhwIjoyMDc4NDMyMjU3fQ.33Y9KlLDnZrD6ooNt2k6d4-Kl-ENz9efBi0D-pUPFos" \
node test-courses-setup.js
```

---

### الخطوة 3: شغّل المشروع

```bash
npm run dev
```

---

### الخطوة 4: افتح الصفحة

اذهب إلى:
```
http://localhost:3000/courses
```

---

## 🔍 التشخيص:

### افتح Console في المتصفح (F12)

يجب أن ترى:
```
Current user role: admin
```
أو
```
Current user role: moderator
```

### إذا كان الـ role مختلف:

**في Supabase SQL Editor**، شغل:
```sql
-- عرض role الخاص بك
SELECT id, name, email, role FROM users WHERE email = 'your-email@example.com';

-- إذا كنت تريد تغيير role إلى admin
UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
```

---

## 🎯 الأدوار المسموح لها:

الآن الأدوار التالية يمكنها **إضافة/تعديل/حذف** الكورسات:
- ✅ `admin`
- ✅ `moderator`
- ✅ `team_leader`

جميع الأدوار الأخرى يمكنها **المشاهدة والتسجيل** فقط.

---

## 🐛 إذا لم يظهر الزر بعد:

### 1. تحقق من Console
افتح F12 → Console وابحث عن:
```
Current user role: YOUR_ROLE
```

### 2. تحقق من جدول users
في Supabase → Table Editor → users:
- تأكد أن حسابك موجود
- تأكد أن الـ `role` صحيح

### 3. تحقق من الـ uid
تأكد أن الـ `uid` في جدول users يطابق الـ `id` من auth.users

### 4. Refresh كامل
اضغط Ctrl+Shift+R (Hard Refresh)

---

## 📞 إذا استمرت المشكلة:

أرسل لي:
1. نص من Console (F12)
2. لقطة شاشة من جدول users
3. لقطة شاشة من الصفحة

---

**جرب الآن! 🚀**
