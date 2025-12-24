# Scripts - XFuse Marketing Management System

هذا المجلد يحتوي على scripts مساعدة لإعداد وإدارة المشروع.

## المحتويات

### 1. `setup-storage.ts`
**الوصف:** إنشاء وإعداد Supabase Storage buckets

**الاستخدام:**
```bash
npx tsx scripts/setup-storage.ts
```

**ماذا يفعل:**
- ✅ إنشاء bucket `avatars` لصور المستخدمين
- ✅ تكوين إعدادات الحماية والحد الأقصى لحجم الملفات (5MB)
- ✅ تحديد أنواع الملفات المسموح بها (PNG, JPEG, JPG, WebP)

**ملاحظات:**
- يجب إضافة Storage Policies يدوياً في Supabase Dashboard
- راجع [SETUP_INSTRUCTIONS.md](../SETUP_INSTRUCTIONS.md#3️⃣-إعداد-storage-buckets-للصور-والملفات) للتفاصيل

## المتطلبات

قبل تشغيل أي script، تأكد من:

1. **تثبيت المكتبات:**
   ```bash
   npm install
   ```

2. **ملف `.env` محدّث:**
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```

3. **tsx مثبت (يأتي مع المشروع):**
   ```bash
   npm install -D tsx
   ```

## الأخطاء الشائعة

### خطأ: "Missing Supabase credentials"
**الحل:** تحقق من ملف `.env` وتأكد من وجود جميع المتغيرات المطلوبة.

### خطأ: "Bucket already exists"
**الحل:** هذا ليس خطأ فعلي - يعني أن الـ bucket موجود بالفعل. يمكنك المتابعة.

### خطأ: "Service role key invalid"
**الحل:**
1. افتح Supabase Dashboard
2. اذهب إلى Settings > API
3. انسخ `service_role` key (وليس `anon` key)
4. حدّث `.env`

## إضافة Scripts جديدة

عند إضافة script جديد:

1. **أنشئ الملف في هذا المجلد:**
   ```typescript
   // scripts/my-script.ts
   import { createClient } from '@supabase/supabase-js';
   import * as dotenv from 'dotenv';
   import * as path from 'path';

   dotenv.config({ path: path.join(__dirname, '..', '.env') });

   async function myScript() {
     // Your code here
   }

   myScript();
   ```

2. **أضف وصف في هذا الملف**

3. **اختبر Script:**
   ```bash
   npx tsx scripts/my-script.ts
   ```

4. **(اختياري) أضف npm script في `package.json`:**
   ```json
   {
     "scripts": {
       "setup:my-feature": "tsx scripts/my-script.ts"
     }
   }
   ```

## Best Practices

1. ✅ استخدم `dotenv` لتحميل متغيرات البيئة
2. ✅ أضف معالجة للأخطاء (`try/catch`)
3. ✅ اطبع رسائل واضحة للمستخدم
4. ✅ استخدم emojis لتوضيح الحالة (✅ ❌ ⚠️ 📦)
5. ✅ أضف تعليقات توضيحية

## الدعم

للمزيد من المعلومات، راجع:
- [SETUP_INSTRUCTIONS.md](../SETUP_INSTRUCTIONS.md)
- [Supabase Documentation](https://supabase.com/docs)
