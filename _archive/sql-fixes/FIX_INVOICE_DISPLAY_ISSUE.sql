-- 🛠️ حل مشكلة عدم ظهور الفواتير المعلقة
-- المشكلة: الإحصائيات تظهر 7 فواتير لكن القائمة فارغة
-- السبب: PGRST116 - Schema cache غير محدث

-- ========================================
-- الخطوة 1: إعادة تحميل Schema Cache
-- ========================================
NOTIFY pgrst, 'reload schema';

-- انتظر 2 ثانية
SELECT pg_sleep(2);

-- ========================================
-- الخطوة 2: التحقق من Foreign Key
-- ========================================
DO $$
DECLARE
  fk_exists BOOLEAN;
BEGIN
  -- تحقق من وجود Foreign Key
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'client_invoices_client_id_fkey'
      AND table_name = 'client_invoices'
  ) INTO fk_exists;

  IF NOT fk_exists THEN
    -- إذا لم يكن موجوداً، أنشئه
    RAISE NOTICE 'Foreign Key غير موجود - جاري الإنشاء...';

    ALTER TABLE client_invoices
    ADD CONSTRAINT client_invoices_client_id_fkey
    FOREIGN KEY (client_id)
    REFERENCES clients(id)
    ON DELETE CASCADE;

    RAISE NOTICE '✅ تم إنشاء Foreign Key بنجاح';
  ELSE
    RAISE NOTICE '✅ Foreign Key موجود بالفعل';
  END IF;
END $$;

-- ========================================
-- الخطوة 3: إعادة تحميل Schema مرة أخرى
-- ========================================
NOTIFY pgrst, 'reload schema';

-- ========================================
-- الخطوة 4: التحقق من البيانات
-- ========================================

-- عرض الفواتير المعلقة مع بيانات العملاء
SELECT
  ci.id,
  ci.invoice_number,
  ci.total_amount,
  ci.approval_status,
  ci.created_at,
  c.id AS client_id,
  c.name AS client_name,
  c.business_name
FROM client_invoices ci
INNER JOIN clients c ON ci.client_id = c.id
WHERE ci.approval_status = 'pending_approval'
ORDER BY ci.created_at DESC;

-- ========================================
-- النتيجة المتوقعة
-- ========================================
-- يجب أن ترى 7 فواتير مع بيانات العملاء
-- إذا ظهرت البيانات هنا، فالمشكلة في Frontend فقط
-- وستُحل بإعادة تشغيل Next.js dev server
