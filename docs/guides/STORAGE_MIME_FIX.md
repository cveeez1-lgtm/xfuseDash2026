# إصلاح مشكلة رفع الملفات - MIME Types

## المشكلة

عند محاولة رفع ملفات PDF أو Word أو Excel، تظهر رسالة خطأ:
```
Error uploading files: mime type [TYPE] is not supported
```

## السبب

Supabase Storage يحتوي على قائمة محدودة من MIME types المسموحة لكل bucket. بعض المتصفحات ترسل MIME types مختلفة عن المتوقعة.

## الحل

### الخطوة 1: تطبيق Migration 011

انتقل إلى Supabase SQL Editor:
👉 https://supabase.com/dashboard/project/jpnilzwszqiubxhvqtjt/sql/new

انسخ والصق الكود التالي ثم اضغط "Run":

```sql
-- Fix MIME types for storage buckets
-- Add more comprehensive MIME type support including common variations

-- Update client-documents bucket with comprehensive MIME types
UPDATE storage.buckets
SET
  file_size_limit = 104857600, -- 100MB
  allowed_mime_types = ARRAY[
    -- Images
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/gif',
    'image/bmp',
    'image/tiff',
    -- PDF
    'application/pdf',
    -- Microsoft Word
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-word',
    'application/vnd.ms-word.document.macroEnabled.12',
    -- Microsoft Excel
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel.sheet.macroEnabled.12',
    'application/vnd.ms-excel.sheet.binary.macroEnabled.12',
    -- Microsoft PowerPoint
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-powerpoint.presentation.macroEnabled.12',
    -- Text files
    'text/plain',
    'text/csv',
    -- Generic fallback
    'application/octet-stream'
  ]::text[]
WHERE id = 'client-documents';

-- Update creative-assets bucket
UPDATE storage.buckets
SET
  file_size_limit = 104857600, -- 100MB
  allowed_mime_types = ARRAY[
    -- Images
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/gif',
    'image/svg+xml',
    'image/bmp',
    'image/tiff',
    -- Videos
    'video/mp4',
    'video/quicktime',
    'video/x-msvideo',
    'video/webm',
    'video/mpeg',
    'video/x-ms-wmv',
    -- PDF
    'application/pdf',
    -- Archives
    'application/zip',
    'application/x-zip-compressed',
    'application/x-rar-compressed',
    'application/x-7z-compressed',
    -- Adobe files
    'application/postscript',
    'image/vnd.adobe.photoshop',
    -- Generic fallback
    'application/octet-stream'
  ]::text[]
WHERE id = 'creative-assets';

-- Update chat-attachments bucket
UPDATE storage.buckets
SET
  file_size_limit = 104857600, -- 100MB
  allowed_mime_types = ARRAY[
    -- Images
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/gif',
    'image/bmp',
    -- PDF
    'application/pdf',
    -- Microsoft Office
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    -- Text files
    'text/plain',
    'text/csv',
    -- Generic fallback
    'application/octet-stream'
  ]::text[]
WHERE id = 'chat-attachments';
```

### الخطوة 2: التحقق من التطبيق

بعد تشغيل الكود أعلاه، قم بالتحقق بتشغيل:

```bash
node check-mime-types.js
```

يجب أن ترى MIME types جديدة تشمل `application/octet-stream` وجميع أنواع Microsoft Office.

### الخطوة 3: اختبار رفع الملفات

1. انتقل إلى صفحة العملاء
2. اختر أي عميل
3. اذهب إلى تبويب "أبحاث السوق"
4. جرب رفع ملف PDF أو Word أو Excel

## التحسينات المُطبقة في الكود

### 1. في `use-file-upload.ts`:

تم إضافة:
- ✅ تحقق من امتداد الملف (fallback)
- ✅ سجلات console مفصلة للتتبع
- ✅ رسائل خطأ واضحة بالعربية
- ✅ معالجة أفضل لأخطاء Supabase

### 2. MIME Types المدعومة الآن:

**client-documents:**
- جميع الصور (PNG, JPG, WEBP, GIF, BMP, TIFF)
- PDF
- جميع صيغ Word (DOC, DOCX, مع Macros)
- جميع صيغ Excel (XLS, XLSX, مع Macros)
- جميع صيغ PowerPoint (PPT, PPTX, مع Macros)
- ملفات نصية (TXT, CSV)
- **Generic fallback: `application/octet-stream`** ⭐

**creative-assets:**
- جميع الصور (بما في ذلك SVG)
- الفيديو (MP4, MOV, AVI, WEBM, MPEG, WMV)
- PDF
- ملفات مضغوطة (ZIP, RAR, 7Z)
- ملفات Adobe (AI, PSD)
- Generic fallback ⭐

**chat-attachments:**
- الصور الأساسية
- PDF
- Microsoft Office (Word, Excel, PowerPoint)
- ملفات نصية
- Generic fallback ⭐

## إذا استمرت المشكلة

### إذا كان الملف من نوع معين لا يعمل:

1. افتح Console في المتصفح (F12)
2. جرب رفع الملف
3. ابحث عن رسالة "📤 Uploading file:"
4. انسخ الـ `fileType` من الرسالة
5. أضف هذا النوع إلى القائمة في SQL أعلاه

### مثال: إضافة نوع MIME جديد

```sql
UPDATE storage.buckets
SET
  allowed_mime_types = allowed_mime_types || ARRAY['نوع-جديد-هنا']::text[]
WHERE id = 'client-documents';
```

## الفائدة من `application/octet-stream`

هذا النوع يُعتبر "fallback" عام يسمح برفع أي ملف لم يتم التعرف على نوعه بدقة من المتصفح.

⚠️ **ملاحظة أمنية:** هذا آمن لأن:
1. لدينا حد أقصى لحجم الملف (100MB)
2. التطبيق يتحقق من امتداد الملف أيضاً
3. RLS policies تحمي من الوصول غير المصرح

## الأدوات المساعدة

### فحص MIME types الحالية:
```bash
node check-mime-types.js
```

### اختبار رفع ملف:
```bash
node test-upload.js
```

### فحص RLS Policies:
```bash
node check-policies.js
```

---

**تاريخ الإنشاء:** 2025-11-12
**Migration:** 011_fix_mime_types.sql
**الحالة:** جاهز للتطبيق ✅
