# 🔒 تحديث صلاحيات الحسابات - المدير فقط

## ✅ التحديث الجديد:

### الصلاحيات الجديدة:

1. ✅ **الكل يقدر يشوف الحسابات** (قراءة فقط)
2. 🔒 **المدير فقط يقدر يضيف حسابات جديدة**
3. 🔒 **المدير فقط يقدر يعدل الحسابات**
4. 🔒 **المدير فقط يقدر يحذف الحسابات**
5. 🔒 **المدير فقط يقدر يرفع/يحذف صور الحسابات**

---

## 🚀 التطبيق:

### الطريقة الأولى: السكريبت (مُوصى بها)

```bash
NEXT_PUBLIC_SUPABASE_URL=https://jpnilzwszqiubxhvqtjt.supabase.co \
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpwbmlsendzenFpdWJ4aHZxdGp0Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2Mjg1NjI1NywiZXhwIjoyMDc4NDMyMjU3fQ.33Y9KlLDnZrD6ooNt2k6d4-Kl-ENz9efBi0D-pUPFos" \
node apply-accounts-admin-only.js
```

### الطريقة الثانية: SQL Editor

1. **افتح Supabase Dashboard**
2. **اذهب لـ SQL Editor**
3. **انسخ محتوى:** `supabase/migrations/028_fix_accounts_admin_only.sql`
4. **الصق واضغط Run**

---

## 📋 ما يتم تحديثه:

### Policies القديمة (تُحذف):
- ❌ "Allow authenticated users to insert accounts"
- ❌ "Allow authenticated users to update accounts"
- ❌ "Allow authenticated users to delete accounts"

### Policies الجديدة (تُضاف):
- ✅ "Everyone can view accounts"
- 🔒 "Only admins can insert accounts"
- 🔒 "Only admins can update accounts"
- 🔒 "Only admins can delete accounts"

### Storage Policies:
- ✅ "Everyone can view account site images"
- 🔒 "Only admins can upload account site images"
- 🔒 "Only admins can delete account site images"

---

## 🎯 كيف يعمل:

### للمستخدم العادي:
```
✅ يقدر يشوف الحسابات
❌ لا يقدر يضيف حساب جديد
❌ لا يقدر يعدل حساب
❌ لا يقدر يحذف حساب
❌ لا يقدر يرفع/يحذف صور
```

### للمدير (Admin):
```
✅ يقدر يشوف الحسابات
✅ يقدر يضيف حساب جديد
✅ يقدر يعدل أي حساب
✅ يقدر يحذف أي حساب
✅ يقدر يرفع/يحذف الصور
```

---

## 🔐 التحقق من الصلاحية:

كل policy تتحقق من:
```sql
EXISTS (
  SELECT 1 FROM users
  WHERE uid = auth.uid()
  AND role = 'admin'
)
```

هذا يتأكد أن المستخدم الحالي هو **admin** في جدول `users`.

---

## ✨ بعد التطبيق:

1. **أعد تحميل التطبيق** (F5)
2. **جرب كمستخدم عادي:**
   - لن يستطيع إضافة/تعديل/حذف
   - سيرى رسالة خطأ من Supabase
3. **جرب كـ Admin:**
   - سيستطيع عمل كل شيء ✓

---

## 🐛 حل المشاكل:

### إذا لم يعمل التحديث:

1. **تحقق من أن المستخدم admin:**
   ```sql
   SELECT uid, email, role FROM users WHERE role = 'admin';
   ```

2. **تحقق من الـ policies:**
   ```sql
   SELECT * FROM pg_policies WHERE tablename = 'accounts';
   ```

3. **تحقق من الأخطاء في Console:**
   - افتح Browser DevTools
   - ابحث عن أخطاء RLS

---

✅ **الآن المدير فقط يستطيع إدارة الحسابات!**
