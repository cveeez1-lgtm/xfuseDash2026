-- 🚀 نفّذ هذا الكود الآن في Supabase SQL Editor
-- سيحل مشكلة PGRST116 فوراً

-- 1️⃣ إعادة تحميل Schema Cache
NOTIFY pgrst, 'reload schema';

-- 2️⃣ انتظر ثانيتين
SELECT pg_sleep(2);

-- 3️⃣ إعادة تحميل مرة أخرى للتأكيد
NOTIFY pgrst, 'reload schema';

-- 4️⃣ التحقق من النتيجة
SELECT
  COUNT(*) AS total_pending_invoices,
  '✅ يجب أن يكون العدد 7' AS note
FROM client_invoices
WHERE approval_status = 'pending_approval';

-- ✅ بعد تنفيذ هذا الكود:
-- 1. أعد تشغيل: npm run dev
-- 2. حدّث الصفحة: F5
-- 3. يجب أن ترى الفواتير الآن!
