# 🚀 دليل التشغيل السريع - نظام الكورسات

## ⚡ ابدأ الآن في 3 خطوات!

### الخطوة 1️⃣: تطبيق Migration على Supabase

افتح Terminal واكتب:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://jpnilzwszqiubxhvqtjt.supabase.co \
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpwbmlsendzenFpdWJ4aHZxdGp0Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2Mjg1NjI1NywiZXhwIjoyMDc4NDMyMjU3fQ.33Y9KlLDnZrD6ooNt2k6d4-Kl-ENz9efBi0D-pUPFos" \
node apply-courses-migration.js
```

**أو** انسخ محتوى `supabase/migrations/030_courses_system.sql` والصقه في Supabase SQL Editor.

---

### الخطوة 2️⃣: شغّل المشروع

```bash
npm run dev
```

---

### الخطوة 3️⃣: جرب النظام!

افتح المتصفح واذهب إلى:
```
http://localhost:3000/courses
```

---

## ✅ ماذا تم إنشاؤه؟

### قاعدة البيانات
- ✅ جدول `courses` - الكورسات
- ✅ جدول `course_enrollments` - تسجيل الموظفين
- ✅ Storage bucket: `course_images` - صور الكورسات
- ✅ Functions & Triggers - للحسابات التلقائية

### الصفحات
- ✅ `/courses` - صفحة الكورسات الرئيسية (مثل Accounts تماماً!)

---

## 🎯 الاستخدام

### كمدير (Admin):
1. اضغط "إضافة كورس جديد" ➕
2. املأ البيانات:
   - اسم الكورس
   - رابط الكورس
   - نوع الكورس (مدفوع/مجاني)
   - القسم
   - المستوى
   - السعر والمدة
3. احفظ!

### كموظف:
1. تصفح الكورسات 👀
2. اضغط "ابدأ الكورس" ▶️
3. بعد الانتهاء، اضغط "أنهيت الكورس" ✅
4. سيتم حساب الساعات تلقائياً وإرسال إشعار للمدير! 🎉

---

## 📊 المميزات

### ✨ للموظفين
- عرض جميع الكورسات
- بدء الكورس (يسجل الوقت)
- إنهاء الكورس (يحسب الساعات تلقائياً)
- تتبع الكورسات المكتملة

### 👨‍💼 للمديرين
- إضافة/تعديل/حذف الكورسات
- تحميل صور للكورسات
- استلام إشعارات عند إنهاء الكورس
- عرض إحصائيات شاملة:
  - إجمالي الكورسات
  - كورسات مدفوعة/مجانية
  - التكلفة الإجمالية
  - **ساعات التدريب المستهلكة** ⏱️

---

## 🎨 التصميم

نفس تصميم صفحة الـ Accounts:
- ✅ Dark mode professional
- ✅ Gradient cards
- ✅ Smooth animations
- ✅ Grid & List views
- ✅ Advanced filters
- ✅ Real-time statistics

---

## 🔧 معلومات تقنية

### الأقسام المتاحة
- المتابعة (Follow-up)
- المونتاج (Montage)
- كتابة المحتوى (Content Writing)
- الميديا باير (Media Buyer)
- الإدارة (Management)
- أخرى (Other)

### المستويات
- 🟢 مبتدئ (Beginner)
- 🟡 متوسط (Intermediate)
- 🔴 متقدم (Advanced)

### حساب الساعات
```
الساعات = (وقت الإنهاء - وقت البدء) / 3600 ثانية
```

---

## 🆘 مشاكل شائعة؟

### لا يظهر زر "إضافة كورس"؟
➡️ تأكد أنك مسجل دخول كـ **admin**

### لا تظهر الكورسات؟
➡️ تحقق من تطبيق الـ migration بنجاح

### خطأ في رفع الصور؟
➡️ تأكد من إنشاء storage bucket: `course_images`

---

## 📚 ملفات مهمة

- `supabase/migrations/030_courses_system.sql` - Migration
- `src/app/(app)/courses/page.tsx` - الصفحة الرئيسية
- `apply-courses-migration.js` - سكريبت التطبيق
- `COURSES_SYSTEM_README.md` - الدليل الشامل

---

## 🎉 مبروك!

نظام الكورسات جاهز وشغال! 🚀

للمزيد من التفاصيل، راجع: `COURSES_SYSTEM_README.md`

---

**صُنع بواسطة Claude Code 🤖**
