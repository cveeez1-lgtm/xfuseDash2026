-- ========================================
-- حذف نظام الواتساب بالكامل من قاعدة البيانات
-- ========================================
-- يجب تنفيذ هذا الملف في Supabase SQL Editor

-- 1. حذف السياسات (RLS Policies)
DROP POLICY IF EXISTS "whatsapp_messages_select_authenticated" ON whatsapp_messages;
DROP POLICY IF EXISTS "whatsapp_messages_insert_authenticated" ON whatsapp_messages;
DROP POLICY IF EXISTS "whatsapp_messages_update_authenticated" ON whatsapp_messages;
DROP POLICY IF EXISTS "whatsapp_messages_delete_admin" ON whatsapp_messages;

DROP POLICY IF EXISTS "whatsapp_templates_select_authenticated" ON whatsapp_templates;
DROP POLICY IF EXISTS "whatsapp_templates_insert_admin" ON whatsapp_templates;
DROP POLICY IF EXISTS "whatsapp_templates_update_admin" ON whatsapp_templates;
DROP POLICY IF EXISTS "whatsapp_templates_delete_admin" ON whatsapp_templates;

-- 2. حذف الفهارس (Indexes)
DROP INDEX IF EXISTS idx_whatsapp_client_id;
DROP INDEX IF EXISTS idx_whatsapp_direction;
DROP INDEX IF EXISTS idx_whatsapp_created_at;

-- 3. حذف الجداول
DROP TABLE IF EXISTS whatsapp_messages CASCADE;
DROP TABLE IF EXISTS whatsapp_templates CASCADE;

-- رسالة النجاح
DO $$
BEGIN
  RAISE NOTICE 'تم حذف جداول الواتساب بنجاح';
END $$;
