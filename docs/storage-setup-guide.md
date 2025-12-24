# دليل إعداد Storage في Supabase

## نظرة عامة

هذا الدليل يشرح كيفية إعداد Storage Buckets في Supabase لتطبيق XFuse.

## 🔧 الخطوات المطلوبة

### 1. تطبيق Migrations على قاعدة البيانات

يجب تطبيق جميع ملفات الـ migration على قاعدة بيانات Supabase الخاصة بك:

```bash
# إذا كنت تستخدم Supabase CLI محلياً
npx supabase db reset

# أو تطبيق migration معين
npx supabase db push
```

### 2. التحقق من إنشاء Buckets

بعد تطبيق الـ migrations، يجب أن يتم إنشاء الـ buckets التالية تلقائياً:

#### **avatars** (صور المستخدمين)
- الحد الأقصى: 5 MB
- الأنواع المسموحة: PNG, JPEG, JPG, WebP
- عام (Public): نعم

#### **client-documents** (ملفات العملاء)
- الحد الأقصى: 100 MB
- الأنواع المسموحة:
  - صور: PNG, JPEG, JPG, WebP, GIF
  - مستندات: PDF, Word (.doc, .docx), Excel (.xls, .xlsx), PowerPoint (.ppt, .pptx)
- عام (Public): نعم

#### **creative-assets** (المحتوى الإبداعي)
- الحد الأقصى: 100 MB
- الأنواع المسموحة:
  - صور: PNG, JPEG, JPG, WebP, GIF, SVG
  - فيديو: MP4, QuickTime, AVI, WebM
  - أخرى: PDF, ZIP, RAR
- عام (Public): نعم

#### **chat-attachments** (مرفقات الدردشة)
- الحد الأقصى: 100 MB
- الأنواع المسموحة:
  - صور: PNG, JPEG, JPG, WebP, GIF
  - مستندات: PDF, Word, Excel, Text
- عام (Public): نعم

### 3. التحقق اليدوي في لوحة Supabase

1. افتح لوحة تحكم Supabase: https://app.supabase.com
2. اختر مشروعك
3. انتقل إلى **Storage** من القائمة الجانبية
4. تأكد من وجود الـ buckets الأربعة المذكورة أعلاه

### 4. إذا لم يتم إنشاء Buckets تلقائياً

يمكنك إنشاؤها يدوياً من خلال:

#### أ. عبر لوحة Supabase (الطريقة الأسهل)

1. انتقل إلى **Storage**
2. اضغط على **"New bucket"**
3. املأ البيانات التالية لكل bucket:

**مثال: client-documents**
- Name: `client-documents`
- Public: ✅ (مفعّل)
- File size limit: `104857600` (100MB بالبايت)
- Allowed MIME types: أضف الأنواع من القائمة أعلاه

#### ب. عبر SQL (الطريقة المتقدمة)

قم بتشغيل الملفات التالية بالترتيب في SQL Editor:

```sql
-- تشغيل من SQL Editor في Supabase
-- الملفات موجودة في supabase/migrations/

-- 1. إنشاء Buckets الأساسية
@supabase/migrations/005_storage_buckets.sql

-- 2. تحديث الحدود إلى 100MB
@supabase/migrations/010_update_storage_buckets_limits.sql

-- 3. إصلاح سياسات avatars (إذا لزم الأمر)
@supabase/migrations/009_fix_avatars_upload_policy_v2.sql
```

### 5. التحقق من Row Level Security (RLS) Policies

يجب أن تكون السياسات التالية مطبقة:

#### **avatars**
- ✅ Allow authenticated users to upload avatars
- ✅ Allow authenticated users to update avatars
- ✅ Allow authenticated users to delete avatars
- ✅ Anyone can view avatars (public)

#### **client-documents, creative-assets, chat-attachments**
- ✅ Authenticated users can upload
- ✅ Authenticated users can update
- ✅ Authenticated users can delete
- ✅ Authenticated users can view

## 📝 استخدام الـ Storage في الكود

### رفع ملف واحد

```tsx
import { useFileUpload } from '@/hooks/supabase/use-file-upload';

const { upload, isUploading, progress } = useFileUpload({
  bucket: 'client-documents',
  path: 'market-research/client-123',
  maxSize: 100 * 1024 * 1024, // 100MB
  allowedTypes: ['application/pdf', 'image/png'],
});

const result = await upload(file);
if (result) {
  console.log('File URL:', result.url);
  console.log('File Path:', result.path);
}
```

### رفع ملفات متعددة

```tsx
const { uploadMultiple, isUploading } = useFileUpload({
  bucket: 'client-documents',
  path: 'market-research/client-123',
  maxSize: 100 * 1024 * 1024,
  multiple: true,
});

const results = await uploadMultiple([file1, file2, file3]);
results.forEach((result, index) => {
  if (result) {
    console.log(`File ${index + 1} uploaded:`, result.url);
  }
});
```

## 🐛 استكشاف الأخطاء وحلها

### خطأ: "Bucket not found"

**السبب**: الـ bucket لم يتم إنشاؤه في Supabase

**الحل**:
1. تحقق من تطبيق migrations
2. أنشئ الـ bucket يدوياً من لوحة Supabase
3. تأكد من اسم الـ bucket مطابق للكود

### خطأ: "new row violates row-level security policy"

**السبب**: سياسات RLS تمنع الرفع

**الحل**:
1. تحقق من أن المستخدم مسجل دخول (authenticated)
2. تطبيق migration رقم 009 لإصلاح سياسات avatars
3. تحقق من السياسات في لوحة Supabase → Storage → Policies

### خطأ: "Payload too large"

**السبب**: حجم الملف أكبر من الحد المسموح

**الحل**:
1. تحقق من أن `file_size_limit` في الـ bucket = 104857600 (100MB)
2. طبّق migration رقم 010 لتحديث الحدود
3. تأكد من `maxSize` في hook = 100MB

### خطأ: "Invalid MIME type"

**السبب**: نوع الملف غير مسموح

**الحل**:
1. تحقق من `allowed_mime_types` في الـ bucket
2. أضف نوع الملف المطلوب إلى القائمة
3. طبّق migration رقم 010 للأنواع المحدثة

## ✅ قائمة التحقق النهائية

- [ ] تطبيق جميع migrations على قاعدة البيانات
- [ ] التحقق من وجود 4 buckets في Storage
- [ ] التحقق من أن file_size_limit = 100MB
- [ ] التحقق من RLS policies لكل bucket
- [ ] اختبار رفع ملف واحد
- [ ] اختبار رفع ملفات متعددة
- [ ] اختبار أنواع ملفات مختلفة (PDF, Word, Excel, صور)
- [ ] اختبار رفع ملف بحجم قريب من 100MB

## 📚 ملفات ذات صلة

- [use-file-upload.ts](../src/hooks/supabase/use-file-upload.ts) - Hook لرفع الملفات
- [market-research-section.tsx](../src/components/clients/details/market-research-section.tsx) - مثال على الاستخدام
- [005_storage_buckets.sql](../supabase/migrations/005_storage_buckets.sql) - إنشاء Buckets
- [010_update_storage_buckets_limits.sql](../supabase/migrations/010_update_storage_buckets_limits.sql) - تحديث الحدود

## 🆘 الحصول على المساعدة

إذا واجهت مشاكل:
1. تحقق من console logs في المتصفح
2. تحقق من Supabase logs في لوحة التحكم
3. راجع ملف [USAGE_EXAMPLES.md](../src/hooks/supabase/USAGE_EXAMPLES.md)
