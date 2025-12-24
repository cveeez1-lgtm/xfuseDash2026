# 🚀 XFuse - Quick Setup Instructions

## خطوات سريعة للبدء

### 1️⃣ تطبيق Database Schema على Supabase

#### الطريقة السريعة (SQL Editor):

1. **افتح Supabase Dashboard**
   - اذهب إلى: https://supabase.com/dashboard
   - اختر مشروعك: **xfuseDAsh**

2. **انسخ وطبق الـ Migrations**

   اذهب إلى **SQL Editor** في Supabase واضغط **"New query"**، ثم انسخ والصق المحتوى من الملفات التالية **بالترتيب**:

   **خطوة 1 - Schema:**
   ```bash
   # انسخ محتوى الملف: supabase/migrations/001_initial_schema.sql
   # والصقه في SQL Editor واضغط Run
   ```

   **خطوة 2 - RLS Policies:**
   ```bash
   # انسخ محتوى الملف: supabase/migrations/002_rls_policies.sql
   # والصقه في SQL Editor واضغط Run
   ```

   **خطوة 3 - Seed Data:**
   ```bash
   # انسخ محتوى الملف: supabase/migrations/003_seed_data.sql
   # والصقه في SQL Editor واضغط Run
   ```

3. **تحقق من نجاح التطبيق**
   ```sql
   -- في SQL Editor، شغل هذا Query
   SELECT table_name FROM information_schema.tables
   WHERE table_schema = 'public';

   -- المفروض يظهرلك 13 جدول
   ```

---

### 2️⃣ إنشاء أول مستخدم Admin

#### الخطوة 1: إنشاء Auth User

1. في Supabase Dashboard، اذهب إلى **Authentication** > **Users**
2. اضغط **"Add user"** > **"Create new user"**
3. أدخل:
   - Email: `admin@xfuse.com`
   - Password: `Admin@123` (أو أي كلمة سر قوية)
4. اضغط **"Create user"**
5. **انسخ الـ User UID** (هتلاقيه في صفحة التفاصيل)

#### الخطوة 2: إضافة المستخدم لجدول users

1. ارجع لـ **SQL Editor**
2. شغل هذا Query (استبدل `YOUR_AUTH_UID` بالـ UID اللي نسخته):

```sql
INSERT INTO users (
  uid,
  email,
  role,
  name,
  active,
  employee_id,
  job_title
) VALUES (
  'YOUR_AUTH_UID',  -- ضع الـ UID هنا
  'admin@xfuse.com',
  'admin',
  'مدير النظام',
  true,
  'EMP001',
  'System Administrator'
);
```

3. **تحقق:**
```sql
SELECT * FROM users WHERE email = 'admin@xfuse.com';
```

---

### 3️⃣ إعداد Storage Buckets (للصور والملفات)

#### ✅ تم إنشاء bucket `avatars` تلقائياً!

الآن يجب إضافة Storage Policies يدوياً:

1. افتح [Supabase Dashboard](https://app.supabase.com)
2. اذهب إلى **Storage** > **avatars**
3. اضغط على **Policies**
4. أضف السياسات التالية:

**Policy 1: السماح للمستخدمين برفع الصور**
```sql
CREATE POLICY "Allow authenticated users to upload avatars"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'avatars');
```

**Policy 2: السماح بالقراءة العامة**
```sql
CREATE POLICY "Allow public read access to avatars"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'avatars');
```

**Policy 3: السماح للمستخدمين بتحديث صورهم**
```sql
CREATE POLICY "Allow users to update avatars"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'avatars');
```

**Policy 4: السماح للمستخدمين بحذف صورهم**
```sql
CREATE POLICY "Allow users to delete avatars"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'avatars');
```

---

### 4️⃣ تشغيل المشروع محلياً

```bash
# تأكد إنك في مجلد المشروع
cd /home/user/studio

# تثبيت المكتبات (إذا لم يتم بعد)
npm install

# تشغيل المشروع
npm run dev
```

المشروع هيشتغل على: **http://localhost:9002**

---

### 5️⃣ تسجيل الدخول

1. افتح المتصفح على: http://localhost:9002
2. المفروض يحولك تلقائياً لصفحة Login
3. سجل دخول بـ:
   - **Email**: `admin@xfuse.com`
   - **Password**: الباسورد اللي حطيته في الخطوة 2

---

## ✅ تحقق من كل شيء يعمل

### اختبار Database Access

```sql
-- اختبر إنك تقدر تشوف الـ users
SELECT * FROM users;

-- اختبر إنك تقدر تضيف client
INSERT INTO clients (name, phone, registered_by)
VALUES ('Test Client', '01234567890', (SELECT id FROM users LIMIT 1));

-- اختبر إنك تقدر تشوف الـ clients
SELECT * FROM clients;
```

### اختبار Auth في التطبيق

```typescript
// في console المتصفح، جرب:
import { createClient } from '@/lib/supabase/client';
const supabase = createClient();

// اختبر الـ session
const { data } = await supabase.auth.getSession();
console.log(data.session?.user);
```

---

## 🎯 الخطوات التالية

الآن بعد ما خلصت Setup، تقدر تبدأ:

1. ✅ **إضافة مستخدمين جدد** (من Settings > Users)
2. ✅ **إضافة عملاء** (من Clients > Add Client)
3. ✅ **اختبار الـ Notifications**
4. ✅ **اختبار الـ Dashboard**
5. ✅ **إعداد WhatsApp API** (اختياري)
6. ✅ **إعداد Gemini AI** (موجود بالفعل في .env)

---

## 📚 ملفات مهمة

- 📁 **supabase/README.md** - دليل Database الكامل
- 📁 **src/lib/types.ts** - جميع TypeScript Types
- 📁 **.env** - Environment Variables
- 📁 **supabase/migrations/** - جميع ملفات SQL

---

## 🐛 حل المشاكل الشائعة

### مشكلة: "Bucket not found" عند رفع صورة المستخدم

**السبب:** bucket غير موجود في Supabase Storage

**الحل:**
```bash
npx tsx scripts/setup-storage.ts
```
ثم أضف Storage Policies كما في الخطوة 3️⃣

### مشكلة: "Internal Server Error" عند إضافة مستخدم

**السبب:** متغير البيئة `SUPABASE_SERVICE_ROLE_KEY` غير موجود

**الحل:**
1. تحقق من وجود المتغير في ملف `.env`
2. يجب أن يكون الاسم `SUPABASE_SERVICE_ROLE_KEY` وليس `SUPABASE_SERVICE_KEY`
3. أعد تشغيل خادم التطوير: `npm run dev`

### مشكلة: SyntaxError: Unexpected token 'I', "Internal S"... is not valid JSON

**السبب:** الخادم يعيد HTML بدلاً من JSON (غالباً بسبب خطأ 500)

**الحل:**
1. تحقق من سجل أخطاء الخادم في Terminal
2. تأكد من صحة جميع متغيرات البيئة في `.env`
3. أعد تشغيل الخادم

### مشكلة: "new row violates row-level security policy" عند إضافة مستخدم

**السبب:** RLS policy لا تسمح لـ service_role بإضافة مستخدمين

**الحل:** راجع ملف [QUICK_FIX_USERS.md](QUICK_FIX_USERS.md) لتطبيق SQL في Supabase Dashboard

**أو طبّق هذا SQL مباشرة:**
```sql
DROP POLICY IF EXISTS "users_insert_admin" ON users;
CREATE POLICY "users_insert_admin_or_service"
  ON users FOR INSERT
  TO authenticated, service_role
  WITH CHECK (
    current_setting('role') = 'service_role' OR is_admin()
  );
```

### مشكلة: "permission denied for table users"

**الحل:** RLS بيمنع الوصول. تأكد إنك:
1. مسجل دخول (authenticated)
2. User موجود في جدول `users` بنفس الـ `uid`
3. RLS policies متطبقة صح

### مشكلة: "relation users does not exist"

**الحل:** Schema مش متنفذ. شغل migration `001_initial_schema.sql`

### مشكلة: "function is_admin() does not exist"

**الحل:** Helper functions مش موجودة. شغل migration `002_rls_policies.sql`

### مشكلة: "Cannot read properties of null"

**الحل:** User مش موجود في جدول `users`. راجع الخطوة 2️⃣

---

## 📞 تحتاج مساعدة؟

- **Supabase Docs**: https://supabase.com/docs
- **Next.js Docs**: https://nextjs.org/docs

---

**🎉 مبروك! مشروع XFuse جاهز للاستخدام!**
