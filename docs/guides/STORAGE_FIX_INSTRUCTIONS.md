# 🔧 تعليمات إصلاح مشكلة رفع الملفات

## 🎯 المشكلة

عند محاولة رفع ملف، تظهر رسالة خطأ: **"Bucket not found"**

## ✅ الحل

يجب تطبيق الـ Storage migrations على قاعدة بيانات Supabase الخاصة بك.

---

## 📋 الخطوات (اختر طريقة واحدة)

### الطريقة 1: إعداد يدوي عبر Supabase Dashboard (أسهل طريقة) ⭐

1. **افتح لوحة Supabase**
   - اذهب إلى: https://app.supabase.com
   - اختر مشروعك: `jpnilzwszqiubxhvqtjt`

2. **انتقل إلى SQL Editor**
   - من القائمة الجانبية → **SQL Editor**
   - اضغط **"+ New query"**

3. **انسخ والصق المحتوى**
   - افتح ملف [`supabase/MANUAL_SETUP.sql`](supabase/MANUAL_SETUP.sql) من المشروع
   - انسخ **كل المحتوى** (من أول سطر إلى آخر سطر)
   - الصقه في SQL Editor
   - اضغط **"Run"** أو **Ctrl+Enter**

4. **انتظر حتى ينتهي التنفيذ** ⏳
   - يجب أن ترى رسالة "Success" باللون الأخضر
   - قد تستغرق العملية 10-30 ثانية
   - ⚠️ **ملاحظة:** قد ترى بعض تحذيرات "policy already exists" - هذا طبيعي وسيتم تجاهلها

5. **تحقق من النتيجة**
   - انتقل إلى **Storage** من القائمة الجانبية
   - يجب أن ترى 4 buckets:
     - ✅ avatars
     - ✅ client-documents
     - ✅ creative-assets
     - ✅ chat-attachments

---

### الطريقة 2: استخدام Supabase CLI (للمتقدمين)

```bash
# 1. تثبيت Supabase CLI (إذا لم يكن مثبتاً)
npm install -g supabase

# 2. تسجيل الدخول
supabase login

# 3. ربط المشروع
supabase link --project-ref jpnilzwszqiubxhvqtjt

# 4. تطبيق جميع migrations
supabase db push
```

---

## 🧪 اختبار الحل

بعد تطبيق الخطوات، جرّب:

1. **افتح التطبيق**
2. **اذهب إلى صفحة العميل**
3. **اضغط على "رفع ملف" في قسم "أبحاث السوق"**
4. **اختر ملف PDF أو Word أو Excel أو صورة**
5. **يجب أن يتم الرفع بنجاح!** 🎉

---

## 📊 التحسينات الجديدة

بعد تطبيق الإصلاح، ستحصل على:

✅ **رفع ملفات حتى 100 ميجا** (بدلاً من 10 ميجا)
✅ **رفع ملفات متعددة** (أكثر من ملف في نفس الوقت)
✅ **دعم أنواع ملفات إضافية:**
   - 📄 PDF
   - 📝 Word (.doc, .docx)
   - 📊 Excel (.xls, .xlsx)
   - 📑 PowerPoint (.ppt, .pptx)
   - 🖼️ صور (PNG, JPEG, WebP, GIF)

---

## 🐛 إذا واجهت مشاكل

### المشكلة: "Bucket not found" ما زالت تظهر

**الحل:**
1. تأكد من تطبيق SQL بنجاح
2. افتح **Storage** في لوحة Supabase
3. تحقق من وجود الـ buckets الأربعة
4. إذا لم تكن موجودة، أعد تشغيل SQL

### المشكلة: "new row violates row-level security"

**الحل:**
1. تأكد من تسجيل الدخول
2. تحقق من أن policies تم إنشاؤها:
   ```sql
   SELECT policyname FROM pg_policies
   WHERE tablename = 'objects';
   ```
3. إذا كانت فارغة، أعد تشغيل MANUAL_SETUP.sql

### المشكلة: "Payload too large"

**الحل:**
- تحقق من حجم الملف (يجب أن يكون أقل من 100 ميجا)
- إذا كان الخطأ ما زال موجوداً، شغّل هذا SQL:
  ```sql
  UPDATE storage.buckets
  SET file_size_limit = 104857600
  WHERE id = 'client-documents';
  ```

---

## 📚 ملفات مهمة للمراجعة

- [`supabase/MANUAL_SETUP.sql`](supabase/MANUAL_SETUP.sql) - الإعداد اليدوي الكامل
- [`docs/storage-setup-guide.md`](docs/storage-setup-guide.md) - دليل مفصل
- [`supabase/README.md`](supabase/README.md) - نظرة عامة على قاعدة البيانات

---

## ✅ قائمة التحقق

- [ ] فتحت لوحة Supabase
- [ ] نسخت ولصقت محتوى MANUAL_SETUP.sql
- [ ] شغّلت SQL وظهرت رسالة Success
- [ ] تحققت من وجود 4 buckets في Storage
- [ ] جربت رفع ملف ونجح! 🎉

---

**💡 نصيحة:** احفظ هذا الملف للرجوع إليه لاحقاً!

**🆘 بحاجة للمساعدة؟** راجع [docs/storage-setup-guide.md](docs/storage-setup-guide.md) للتفاصيل الكاملة.
