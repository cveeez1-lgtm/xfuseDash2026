# تعليمات تثبيت قسم المتابعة

## 📋 المتطلبات الأساسية

قبل البدء، تأكد من:
- ✅ وجود قاعدة بيانات Supabase جاهزة
- ✅ وجود جدول `users` و `clients` موجودين
- ✅ صلاحيات الوصول لقاعدة البيانات

---

## 🔧 خطوات التثبيت

### الخطوة 1: تطبيق الـ Migrations

يجب تطبيق ملفات الـ migration بالترتيب:

#### باستخدام Supabase CLI

```bash
# 1. تطبيق migration النظام الأساسي
npx supabase db push supabase/migrations/021_follow_up_system.sql

# 2. تطبيق migration سياسات الأمان
npx supabase db push supabase/migrations/022_follow_up_rls_policies.sql
```

#### أو باستخدام psql مباشرة

```bash
# 1. تعيين متغير DATABASE_URL
export DATABASE_URL="postgresql://[user]:[password]@[host]:[port]/[database]"

# 2. تطبيق الـ migrations
psql $DATABASE_URL -f supabase/migrations/021_follow_up_system.sql
psql $DATABASE_URL -f supabase/migrations/022_follow_up_rls_policies.sql
```

#### أو عبر Supabase Dashboard

1. اذهب إلى [Supabase Dashboard](https://supabase.com/dashboard)
2. اختر مشروعك
3. اذهب لـ **SQL Editor**
4. انسخ محتوى `021_follow_up_system.sql` والصقه
5. اضغط **Run**
6. كرر نفس الخطوات لـ `022_follow_up_rls_policies.sql`

---

### الخطوة 2: التحقق من التثبيت

بعد تطبيق الـ migrations، تحقق من إنشاء الجداول:

```sql
-- التحقق من الجداول الجديدة
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('follow_up_events', 'client_status_history');

-- التحقق من الحقول الجديدة في جدول clients
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'clients'
AND column_name LIKE 'follow_up%';
```

يجب أن ترى:
- جدول `follow_up_events` ✅
- جدول `client_status_history` ✅
- حقول `follow_up_*` في جدول `clients` ✅

---

### الخطوة 3: التحقق من الـ Functions

```sql
-- التحقق من الـ Functions
SELECT routine_name
FROM information_schema.routines
WHERE routine_name IN (
  'get_overdue_events',
  'get_client_timeline',
  'get_follow_up_stats'
);
```

---

### الخطوة 4: التحقق من الـ Triggers

```sql
-- التحقق من الـ Triggers
SELECT trigger_name, event_object_table
FROM information_schema.triggers
WHERE trigger_name IN (
  'trigger_log_client_status_change',
  'update_follow_up_events_updated_at'
);
```

---

### الخطوة 5: التحقق من RLS Policies

```sql
-- التحقق من سياسات RLS
SELECT schemaname, tablename, policyname
FROM pg_policies
WHERE tablename IN ('follow_up_events', 'client_status_history');
```

---

## 🧪 اختبار النظام

### 1. إنشاء موعد تجريبي

```sql
-- أولاً، احصل على client_id و user_id موجودين
SELECT id, name FROM clients LIMIT 1;
SELECT id, name FROM users WHERE role IN ('admin', 'moderator', 'pr') LIMIT 1;

-- ثم أنشئ موعد تجريبي
INSERT INTO follow_up_events (
  client_id,
  assigned_to_id,
  title,
  description,
  status,
  contact_type,
  start_at,
  end_at
) VALUES (
  '[client_id_من_الاستعلام_السابق]',
  '[user_id_من_الاستعلام_السابق]',
  'موعد تجريبي',
  'اختبار النظام',
  'scheduled',
  'phone',
  NOW() + INTERVAL '1 day',
  NOW() + INTERVAL '1 day' + INTERVAL '1 hour'
);
```

### 2. اختبار تغيير حالة العميل

```sql
-- تحديث حالة عميل (سيتم تسجيلها تلقائياً)
UPDATE clients
SET follow_up_status = 'in_progress'
WHERE id = '[client_id]';

-- التحقق من تسجيل التغيير
SELECT * FROM client_status_history
WHERE client_id = '[client_id]'
ORDER BY changed_at DESC
LIMIT 5;
```

### 3. اختبار Function الـ Timeline

```sql
-- الحصول على Timeline العميل
SELECT * FROM get_client_timeline('[client_id]');
```

### 4. اختبار الإحصائيات

```sql
-- الحصول على إحصائيات المتابعة
SELECT * FROM get_follow_up_stats();
```

---

## 🚨 حل المشاكل الشائعة

### المشكلة 1: خطأ "relation does not exist"

**السبب**: الجداول لم يتم إنشاؤها بعد

**الحل**:
```bash
# تأكد من تطبيق الـ migrations بالترتيب الصحيح
psql $DATABASE_URL -f supabase/migrations/021_follow_up_system.sql
```

---

### المشكلة 2: خطأ "permission denied"

**السبب**: سياسات RLS تمنع الوصول

**الحل**:
```sql
-- تأكد من أن المستخدم لديه الدور الصحيح
UPDATE users SET role = 'pr' WHERE id = '[user_id]';

-- أو تطبيق policies مرة أخرى
psql $DATABASE_URL -f supabase/migrations/022_follow_up_rls_policies.sql
```

---

### المشكلة 3: الـ Trigger لا يعمل

**السبب**: الـ function أو الـ trigger لم يتم إنشاؤه

**الحل**:
```sql
-- إعادة إنشاء الـ function والـ trigger
-- انسخ كود الـ function من migration 021
-- ثم:
DROP TRIGGER IF EXISTS trigger_log_client_status_change ON clients;
CREATE TRIGGER trigger_log_client_status_change
  AFTER UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION log_client_status_change();
```

---

### المشكلة 4: الواجهة لا تظهر

**السبب**: المستخدم ليس له الصلاحية المناسبة

**الحل**:
```sql
-- تحديث دور المستخدم
UPDATE users
SET role = 'pr' -- أو 'admin' أو 'moderator'
WHERE uid = '[auth_user_id]';
```

---

## 📊 بيانات تجريبية (اختياري)

إذا أردت إضافة بيانات تجريبية للاختبار:

```sql
-- إضافة حالة متابعة لبعض العملاء
UPDATE clients
SET
  follow_up_status = 'new',
  follow_up_priority = 'high',
  first_contact_at = NOW()
WHERE id IN (SELECT id FROM clients LIMIT 5);

-- إضافة مواعيد تجريبية
INSERT INTO follow_up_events (
  client_id,
  assigned_to_id,
  title,
  contact_type,
  status,
  start_at,
  end_at
)
SELECT
  c.id,
  u.id,
  'مكالمة أولية',
  'phone',
  'scheduled',
  NOW() + (INTERVAL '1 day' * generate_series(1,7)),
  NOW() + (INTERVAL '1 day' * generate_series(1,7)) + INTERVAL '1 hour'
FROM clients c
CROSS JOIN (
  SELECT id FROM users WHERE role = 'pr' LIMIT 1
) u
LIMIT 7;
```

---

## ✅ قائمة التحقق النهائية

قبل الانتقال للإنتاج، تأكد من:

- [ ] تم تطبيق migration 021
- [ ] تم تطبيق migration 022
- [ ] الجداول موجودة (follow_up_events, client_status_history)
- [ ] الحقول موجودة في clients
- [ ] الـ Functions تعمل
- [ ] الـ Triggers تعمل
- [ ] RLS Policies مفعّلة
- [ ] تم اختبار إنشاء موعد
- [ ] تم اختبار تغيير حالة عميل
- [ ] تم اختبار Timeline
- [ ] تم اختبار الإحصائيات
- [ ] الواجهة تظهر للأدوار الصحيحة
- [ ] الفلاتر تعمل
- [ ] الكاليندر يعرض المواعيد

---

## 🔄 إلغاء التثبيت (Rollback)

إذا احتجت إلغاء التثبيت:

```sql
-- 1. حذف الـ Triggers
DROP TRIGGER IF EXISTS trigger_log_client_status_change ON clients;
DROP TRIGGER IF EXISTS update_follow_up_events_updated_at ON follow_up_events;

-- 2. حذف الـ Functions
DROP FUNCTION IF EXISTS log_client_status_change();
DROP FUNCTION IF EXISTS update_updated_at_column();
DROP FUNCTION IF EXISTS get_overdue_events();
DROP FUNCTION IF EXISTS get_client_timeline(UUID);
DROP FUNCTION IF EXISTS get_follow_up_stats(TIMESTAMPTZ, TIMESTAMPTZ);

-- 3. حذف الجداول
DROP TABLE IF EXISTS client_status_history CASCADE;
DROP TABLE IF EXISTS follow_up_events CASCADE;

-- 4. حذف الحقول من clients
ALTER TABLE clients
DROP COLUMN IF EXISTS follow_up_status,
DROP COLUMN IF EXISTS follow_up_priority,
DROP COLUMN IF EXISTS follow_up_owner_id,
DROP COLUMN IF EXISTS first_contact_at,
DROP COLUMN IF EXISTS last_follow_up_at,
DROP COLUMN IF EXISTS next_follow_up_at;
```

---

## 📞 الدعم

إذا واجهت أي مشكلة:

1. راجع سجلات Supabase (Logs)
2. تحقق من console المتصفح
3. راجع هذا الملف مرة أخرى
4. تواصل مع فريق التطوير

---

## 🎉 التهاني!

إذا وصلت إلى هنا ونجحت كل الاختبارات، فقد تم تثبيت قسم المتابعة بنجاح!

استمتع بإدارة أفضل لعملائك! 🚀
