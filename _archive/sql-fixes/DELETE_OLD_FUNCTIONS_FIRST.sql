-- ============================================================
-- الخطوة 1: حذف Functions القديمة (نفّذ هذا أولاً)
-- ============================================================

DROP FUNCTION IF EXISTS approve_invoice(UUID, UUID);
DROP FUNCTION IF EXISTS approve_invoice(UUID, TEXT);
DROP FUNCTION IF EXISTS reject_invoice(UUID, UUID, TEXT);
DROP FUNCTION IF EXISTS reject_invoice(UUID, TEXT, TEXT);

-- ✅ تم حذف Functions القديمة
-- الآن نفّذ الكود الكامل من COPY_PASTE_THIS_TO_SUPABASE.sql
