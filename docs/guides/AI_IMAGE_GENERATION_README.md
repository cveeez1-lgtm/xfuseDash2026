# AI Image Generation Feature - ميزة توليد الصور بالذكاء الاصطناعي

## Overview - نظرة عامة

تم إضافة ميزة جديدة لتوليد الصور بالذكاء الاصطناعي داخل نافذة إضافة الأفكار الإبداعية. هذه الميزة تتيح:
- معالجة محتوى الفكرة (العنوان، الكابشن، ملاحظات التصميم) من خلال Gemini 2.0 Flash لإنشاء برومبت محسّن
- اختيار بين عدة نماذج لتوليد الصور (Gemini أو Hugging Face)
- عرض الصور المولدة داخل النافذة
- حفظ الصور في قاعدة البيانات
- تحميل الصور

---

## Installation Steps - خطوات التثبيت

### 1. تطبيق Migration قاعدة البيانات

يجب تطبيق الـ Migration الخاص بإضافة حقل `generated_images` إلى جدول `creative_ideas`:

**الطريقة الأولى: عبر Supabase SQL Editor**

1. افتح Supabase SQL Editor:
   ```
   https://app.supabase.com/project/jpnilzwszqiubxhvqtjt/sql
   ```

2. افتح الملف: `supabase/migrations/015_add_generated_images_field.sql`

3. انسخ كامل محتوى الملف والصقه في محرر SQL

4. اضغط على **Run** لتطبيق الـ Migration

5. يجب أن ترى رسالة نجاح: ✅ generated_images field added successfully!

**التحقق من النجاح:**
```sql
-- تحقق من وجود الحقل الجديد
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'creative_ideas'
AND column_name = 'generated_images';
```

### 2. إعداد المتغيرات البيئية

تأكد من وجود المتغيرات التالية في ملف `.env.local`:

```env
# Gemini API Key (للبرومبت وتوليد الصور)
GEMINI_API_KEY=your_gemini_api_key_here

# Hugging Face Token (لتوليد الصور)
HUGGING_FACE_TOKEN=your_hugging_face_token_here
```

**ملاحظة:** إذا لم يكن لديك Gemini API Key، احصل عليه من:
https://aistudio.google.com/apikey

---

## Features - المميزات

### 1. توليد البرومبت الذكي
- يقوم Gemini 2.0 Flash بمعالجة جميع تفاصيل الفكرة (العنوان، الكابشن، ملاحظات التصميم، المنصة، نوع المحتوى، الهدف، إلخ)
- ينتج برومبت محترف باللغة الإنجليزية محسّن لتوليد الصور
- البرومبت يتضمن تفاصيل بصرية دقيقة (الألوان، التكوين، الإضاءة، الأسلوب)

### 2. نماذج متعددة لتوليد الصور

**Hugging Face Models:**
- **FLUX.1-dev**: نموذج متقدم من Black Forest Labs - جودة عالية
- **FLUX.1-schnell**: نسخة أسرع من FLUX.1
- **Stable Diffusion XL**: نموذج كلاسيكي موثوق
- **Stable Diffusion 3**: أحدث إصدار من Stability AI

**Google Gemini:**
- **Gemini 2.5 Flash Image**: نموذج Google لتوليد الصور - 500 طلب مجاني يومياً

### 3. حفظ الصور
- جميع الصور المولدة تُحفظ في Supabase Storage (`attachments/generated-images/`)
- معلومات الصور تُحفظ في حقل `generated_images` في جدول `creative_ideas`
- كل صورة مرتبطة بالبرومبت المستخدم والنموذج والتاريخ

### 4. واجهة سهلة الاستخدام
- تبويب جديد "اصنع صورة" مع أيقونة ✨
- عرض محتوى الفكرة الحالي قبل التوليد
- خطوات واضحة: توليد برومبت → اختيار نموذج → توليد صورة
- معاينة الصور مع إمكانية التحميل

---

## Usage - كيفية الاستخدام

### الخطوة 1: افتح نافذة إضافة فكرة جديدة
1. اذهب إلى صفحة Creative Content Calendar
2. اضغط على أي تاريخ أو على زر "إضافة فكرة"
3. املأ المعلومات الأساسية في تبويب "التخطيط":
   - اختر العميل
   - أدخل العنوان
   - اختر المنصة (Instagram, Facebook, إلخ)
   - اختر نوع المحتوى (صورة، فيديو، إلخ)

### الخطوة 2: أضف تفاصيل إبداعية (اختياري لكن مفيد)
في تبويب "الإبداع":
- أضف الكابشن/النص
- أضف ملاحظات التصميم
- أضف أي تفاصيل أخرى تريدها في الصورة

### الخطوة 3: انتقل إلى تبويب "اصنع صورة" ✨
1. سترى ملخص بالمحتوى الحالي للفكرة
2. اضغط على زر "أنشئ برومبت من المحتوى"
3. انتظر بضع ثوانٍ حتى يتم توليد البرومبت من Gemini
4. سيظهر البرومبت المولّد في صندوق أزرق

### الخطوة 4: اختر النموذج وولِّد الصورة
1. اختر نموذج توليد الصور من القائمة المنسدلة:
   - FLUX.1-dev (موصى به - جودة عالية)
   - FLUX.1-schnell (أسرع)
   - Stable Diffusion XL
   - Stable Diffusion 3
   - Gemini 2.5 Flash Image

2. اضغط على زر "ولِّد الصورة"
3. انتظر حتى تتولد الصورة (قد يستغرق 10-30 ثانية حسب النموذج)

### الخطوة 5: عرض وتحميل الصور
- ستظهر الصورة المولدة في شبكة الصور
- معلومات كل صورة: النموذج المستخدم، التاريخ
- اضغط على زر "تحميل الصورة" لحفظها على جهازك
- يمكنك توليد عدة صور بنماذج مختلفة

### الخطوة 6: احفظ الفكرة
- اضغط "إضافة الفكرة" في الأسفل
- ستُحفظ الفكرة مع جميع الصور المولدة في قاعدة البيانات

---

## API Routes - المسارات البرمجية

### 1. `/api/generate-prompt` - توليد البرومبت
**Method:** POST

**Request Body:**
```json
{
  "title": "عنوان الفكرة",
  "caption": "نص الكابشن",
  "designNotes": "ملاحظات التصميم",
  "platform": "instagram",
  "contentType": "image",
  "postGoal": "awareness",
  "contentPillar": "product",
  "language": "ar",
  "targetAudience": "الجمهور المستهدف",
  "aspectRatio": "1:1"
}
```

**Response:**
```json
{
  "success": true,
  "prompt": "Professional image generation prompt in English..."
}
```

### 2. `/api/generate-image-hf` - توليد صورة (Hugging Face)
**Method:** POST

**Request Body:**
```json
{
  "prompt": "The generated prompt from step 1",
  "model": "flux-dev",
  "ideaId": "uuid-of-idea-if-editing"
}
```

**Response:**
```json
{
  "success": true,
  "imageUrl": "https://...",
  "storagePath": "generated-images/...",
  "model": "flux-dev",
  "modelEndpoint": "black-forest-labs/FLUX.1-dev"
}
```

### 3. `/api/generate-image-gemini` - توليد صورة (Gemini)
**Method:** POST

**Request Body:**
```json
{
  "prompt": "The generated prompt from step 1",
  "ideaId": "uuid-of-idea-if-editing"
}
```

**Response:**
```json
{
  "success": true,
  "imageUrl": "https://...",
  "storagePath": "generated-images/...",
  "model": "gemini-2.5-flash",
  "modelEndpoint": "Google Gemini"
}
```

---

## Database Schema - هيكل قاعدة البيانات

### حقل `generated_images` في جدول `creative_ideas`

**Type:** JSONB Array

**Structure:**
```json
[
  {
    "url": "https://supabase-storage-url/...",
    "storage_path": "generated-images/generated-...-timestamp.png",
    "prompt": "The prompt used to generate this image",
    "model": "flux-dev",
    "model_endpoint": "black-forest-labs/FLUX.1-dev",
    "generated_at": "2025-01-13T12:00:00.000Z"
  }
]
```

**Query Examples:**
```sql
-- الحصول على جميع الأفكار مع صورها المولدة
SELECT
  id,
  title,
  generated_images,
  jsonb_array_length(generated_images) as image_count
FROM creative_ideas
WHERE generated_images IS NOT NULL
AND jsonb_array_length(generated_images) > 0;

-- الحصول على إجمالي الصور المولدة
SELECT
  SUM(jsonb_array_length(generated_images)) as total_generated_images
FROM creative_ideas
WHERE generated_images IS NOT NULL;

-- البحث في الصور حسب النموذج
SELECT
  id,
  title,
  generated_images
FROM creative_ideas
WHERE generated_images::text LIKE '%flux-dev%';
```

---

## Troubleshooting - حل المشاكل

### المشكلة: خطأ "GEMINI_API_KEY is not defined"
**الحل:**
1. تأكد من إضافة `GEMINI_API_KEY` في ملف `.env.local`
2. أعد تشغيل السيرفر: `npm run dev`

### المشكلة: خطأ "Hugging Face API error"
**الحل:**
1. تحقق من صحة `HUGGING_FACE_TOKEN` في `.env.local`
2. قد يكون النموذج مشغولاً، جرب نموذج آخر (flux-schnell أسرع)
3. تحقق من حصتك المجانية على Hugging Face

### المشكلة: الصورة لا تظهر
**الحل:**
1. تحقق من سياسات Storage في Supabase (يجب أن تكون public)
2. تحقق من Console في المتصفح للأخطاء
3. تأكد من أن مجلد `attachments/generated-images/` موجود في Storage

### المشكلة: "يجب توليد البرومبت أولاً"
**الحل:**
1. اضغط على زر "أنشئ برومبت من المحتوى" أولاً
2. تأكد من وجود عنوان على الأقل في الفكرة
3. انتظر حتى تظهر رسالة "تم توليد البرومبت بنجاح"

---

## Technical Details - التفاصيل التقنية

### Dependencies - المكتبات المستخدمة
- `@google/generative-ai`: للتواصل مع Gemini API
- `next/image`: لعرض الصور المولدة
- `lucide-react`: للأيقونات (Sparkles, Download, ImageIcon)

### Storage - التخزين
- **Location:** Supabase Storage bucket: `attachments`
- **Path:** `generated-images/generated-{ideaId}-{timestamp}.png`
- **Access:** Public (يمكن الوصول عبر URL مباشر)

### Performance - الأداء
- توليد البرومبت: 2-5 ثوانٍ
- توليد الصورة (FLUX.1-schnell): 5-15 ثانية
- توليد الصورة (FLUX.1-dev): 15-30 ثانية
- توليد الصورة (Stable Diffusion): 10-20 ثانية
- توليد الصورة (Gemini): 5-15 ثانية

### Limits - الحدود
- **Gemini API:** 60 طلب في الدقيقة (مجاني)
- **Hugging Face:** حسب الخطة (المجانية محدودة)
- **Storage:** حسب خطة Supabase الخاصة بك

---

## Future Enhancements - تحسينات مستقبلية

- [ ] إضافة إمكانية تعديل البرومبت يدوياً قبل التوليد
- [ ] إضافة معاينة الصور السابقة عند تعديل فكرة موجودة
- [ ] إضافة إمكانية حذف صورة محددة
- [ ] إضافة خيارات متقدمة للتحكم في التوليد (guidance scale, steps, etc.)
- [ ] دعم توليد صور متعددة في طلب واحد
- [ ] إضافة تقييم للصور (rating system)
- [ ] تصدير تقرير بجميع الصور المولدة

---

## Support - الدعم

للمساعدة أو الأسئلة:
- راجع ملفات التوثيق الأخرى: `CREATIVE_IDEAS_MIGRATION.md`, `README_CREATIVE_IDEAS.md`
- تحقق من الـ Console في المتصفح للأخطاء التفصيلية
- راجع Supabase Logs لأخطاء قاعدة البيانات

---

**تم التطوير:** يناير 2025
**الإصدار:** 1.0.0
