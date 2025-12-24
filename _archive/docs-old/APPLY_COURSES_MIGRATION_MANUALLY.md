# 🔧 تطبيق Migration الكورسات يدوياً على Supabase

## ⚠️ المشكلة
السكريبت لا يستطيع تنفيذ SQL statements مباشرة عبر Supabase API.

## ✅ الحل (3 دقائق فقط!)

### الخطوة 1: افتح Supabase Dashboard
1. اذهب إلى: https://supabase.com/dashboard
2. اختر مشروعك: `jpnilzwszqiubxhvqtjt`
3. من القائمة الجانبية، اختر **SQL Editor**

### الخطوة 2: انسخ الـ Migration
1. افتح الملف: `supabase/migrations/030_courses_system.sql`
2. **انسخ كل المحتوى** (Ctrl+A ثم Ctrl+C)

### الخطوة 3: نفذ الـ Migration
1. في SQL Editor، الصق المحتوى (Ctrl+V)
2. اضغط **Run** أو (Ctrl+Enter)
3. انتظر حتى تظهر رسالة النجاح ✅

### الخطوة 4: تحقق من النجاح
بعد التنفيذ، يجب أن تشاهد رسالة مشابهة لهذه:

```
✅ ATTENDANCE SYSTEM INSTALLED SUCCESSFULLY!
========================================
📊 Created:
   - 2 Tables (courses, course_enrollments)
   - 3 Functions
   - 3 Triggers
   - Complete RLS policies
```

---

## 🔍 التحقق من التثبيت

### 1. تحقق من الجداول
في Supabase Dashboard → **Table Editor**، يجب أن ترى:
- ✅ `courses`
- ✅ `course_enrollments`

### 2. تحقق من Storage
في Supabase Dashboard → **Storage**، يجب أن ترى:
- ✅ `course_images` bucket

### 3. جرب الصفحة
افتح متصفحك:
```
http://localhost:3000/courses
```

يجب أن تشاهد صفحة الكورسات بدون أخطاء!

---

## 📝 ملاحظات مهمة

### إذا ظهر خطأ "already exists"
✅ **لا تقلق!** هذا يعني أن الجدول موجود بالفعل، وهذا طبيعي.

### إذا لم يعمل شيء
جرب هذه الخطوات:
1. احذف الجداول القديمة (إن وجدت):
   ```sql
   DROP TABLE IF EXISTS course_enrollments CASCADE;
   DROP TABLE IF EXISTS courses CASCADE;
   ```
2. ثم نفذ الـ migration كاملاً مرة أخرى

---

## ✅ الخطوات التالية

بعد التطبيق الناجح:

1. **شغّل المشروع**:
   ```bash
   npm run dev
   ```

2. **اذهب إلى الكورسات**:
   ```
   http://localhost:3000/courses
   ```

3. **جرب إضافة كورس** (كمدير):
   - اضغط "إضافة كورس جديد"
   - املأ البيانات
   - احفظ

4. **جرب بدء كورس** (كموظف):
   - اضغط "ابدأ الكورس"
   - ثم "أنهيت الكورس"
   - شاهد الساعات المحسوبة تلقائياً!

---

## 🆘 إذا واجهت مشكلة

اطلب مني المساعدة وأخبرني:
1. نص الخطأ الكامل
2. في أي خطوة توقفت
3. لقطة شاشة (إن أمكن)

---

**جاهز؟ ابدأ من الخطوة 1! 🚀**
