-- ============================================================
-- Fix PGRST116: Could not find relationship in schema cache
-- ============================================================
-- المشكلة: Supabase PostgREST لا يجد العلاقة بين client_invoices و clients
-- السبب: Schema Cache لم يتم تحديثه بعد آخر migration
--
-- الحل الشامل:
-- 1. التحقق من وجود جميع Foreign Keys
-- 2. إعادة إنشائها إذا لزم الأمر
-- 3. تحديث Schema Cache
-- ============================================================

DO $$
BEGIN
  -- ============================================================
  -- 1. Foreign Key: client_invoices.client_id -> clients.id
  -- ============================================================

  -- حذف Foreign Key القديم إذا كان موجوداً
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'client_invoices_client_id_fkey'
      AND table_name = 'client_invoices'
  ) THEN
    ALTER TABLE client_invoices DROP CONSTRAINT client_invoices_client_id_fkey;
    RAISE NOTICE '✓ تم حذف Foreign Key القديم: client_invoices_client_id_fkey';
  END IF;

  -- إضافة Foreign Key جديد
  ALTER TABLE client_invoices
  ADD CONSTRAINT client_invoices_client_id_fkey
  FOREIGN KEY (client_id)
  REFERENCES clients(id)
  ON DELETE CASCADE;

  RAISE NOTICE '✓ تم إنشاء Foreign Key جديد: client_invoices_client_id_fkey';

  -- ============================================================
  -- 2. Foreign Key: client_invoices.deal_id -> client_deals.id
  -- ============================================================

  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'client_invoices_deal_id_fkey'
      AND table_name = 'client_invoices'
  ) THEN
    ALTER TABLE client_invoices DROP CONSTRAINT client_invoices_deal_id_fkey;
  END IF;

  -- التحقق من وجود جدول client_deals أولاً
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_name = 'client_deals'
  ) THEN
    ALTER TABLE client_invoices
    ADD CONSTRAINT client_invoices_deal_id_fkey
    FOREIGN KEY (deal_id)
    REFERENCES client_deals(id)
    ON DELETE SET NULL;

    RAISE NOTICE '✓ تم إنشاء Foreign Key: client_invoices_deal_id_fkey';
  END IF;

  -- ============================================================
  -- 3. إنشاء Indexes إذا لم تكن موجودة (لتحسين الأداء)
  -- ============================================================

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'idx_client_invoices_client_id'
  ) THEN
    CREATE INDEX idx_client_invoices_client_id ON client_invoices(client_id);
    RAISE NOTICE '✓ تم إنشاء Index: idx_client_invoices_client_id';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'idx_client_invoices_approval_status'
  ) THEN
    CREATE INDEX idx_client_invoices_approval_status ON client_invoices(approval_status);
    RAISE NOTICE '✓ تم إنشاء Index: idx_client_invoices_approval_status';
  END IF;

END $$;

-- ============================================================
-- 4. تحديث Schema Cache (أهم خطوة!)
-- ============================================================

-- إعادة تحميل Schema مرة واحدة
NOTIFY pgrst, 'reload schema';

-- انتظار ثانيتين للتأكد من تحديث الـ cache
SELECT pg_sleep(2);

-- إعادة تحميل مرة أخرى للتأكيد
NOTIFY pgrst, 'reload schema';

-- ============================================================
-- 5. التحقق من نجاح الحل
-- ============================================================

-- عرض جميع Foreign Keys في client_invoices
SELECT
  tc.constraint_name AS fk_name,
  kcu.column_name AS column_name,
  ccu.table_name AS referenced_table,
  ccu.column_name AS referenced_column,
  '✅ موجود' AS status
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name = 'client_invoices'
ORDER BY kcu.column_name;

-- اختبار الـ JOIN بين client_invoices و clients
SELECT
  COUNT(*) AS total_invoices,
  '✅ العلاقة تعمل بنجاح' AS message
FROM client_invoices ci
INNER JOIN clients c ON ci.client_id = c.id
WHERE ci.approval_status = 'pending_approval';

-- ============================================================
-- النتيجة المتوقعة:
-- ============================================================
-- يجب أن ترى:
-- 1. ✅ Foreign Keys موجودة (client_invoices_client_id_fkey)
-- 2. ✅ عدد الفواتير المعلقة (مثل 7)
-- 3. ✅ لا توجد أخطاء
-- ============================================================
