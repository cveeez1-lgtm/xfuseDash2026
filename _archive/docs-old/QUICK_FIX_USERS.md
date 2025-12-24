# 🔧 إصلاح سريع - مشكلة إضافة المستخدمين

## المشكلة
عند محاولة إضافة مستخدم جديد، يظهر الخطأ:
```
new row violates row-level security policy
```

## الحل (خطوة واحدة فقط!)

### تطبيق Migration في Supabase SQL Editor

1. **افتح Supabase Dashboard**
   - اذهب إلى: https://app.supabase.com
   - اختر مشروعك

2. **اذهب إلى SQL Editor**
   - من القائمة الجانبية، اضغط على **SQL Editor**
   - اضغط **"New query"**

3. **انسخ والصق هذا SQL**

```sql
-- Fix users INSERT policy to allow service_role
-- This allows the API route to create users using service_role key

-- Drop old policy
DROP POLICY IF EXISTS "users_insert_admin" ON users;

-- Create new policy
CREATE POLICY "users_insert_admin_or_service"
  ON users FOR INSERT
  TO authenticated, service_role
  WITH CHECK (
    -- Allow if service_role (bypass check)
    current_setting('role') = 'service_role'
    OR
    -- Allow if authenticated user is admin
    is_admin()
  );
```

4. **اضغط Run (أو Ctrl+Enter)**

5. **تحقق من النجاح**
   - يجب أن ترى "Success. No rows returned"

---

## التحقق

بعد تطبيق SQL أعلاه، جرب:

1. افتح التطبيق: http://localhost:9002
2. اذهب إلى صفحة المستخدمين
3. اضغط "إضافة مستخدم جديد"
4. املأ البيانات واضغط "إضافة مستخدم"
5. يجب أن يعمل بدون أخطاء! ✅

---

## ماذا تم إصلاحه؟

### في الكود
✅ تم تعديل [route.ts:86](/home/user/studio/src/app/api/users/create/route.ts#L86) لاستخدام `adminClient` بدلاً من `supabase` عادي

### في Database
✅ تم تحديث RLS policy للسماح لـ service_role بإضافة مستخدمين

---

## المشاكل السابقة (تم حلها)

- ✅ خطأ "Bucket not found" - تم إنشاء bucket
- ✅ خطأ "Internal Server Error" - تم تصحيح اسم المتغير في .env
- ✅ خطأ "SyntaxError JSON" - تم إصلاح API response
- 🔧 خطأ "row-level security policy" - يتطلب تطبيق SQL أعلاه

---

**ملاحظة:** إذا لم ينجح، تأكد من:
1. تطبيق SQL بنجاح في Supabase
2. إعادة تشغيل خادم التطوير: `npm run dev`
3. تحديث الصفحة في المتصفح
