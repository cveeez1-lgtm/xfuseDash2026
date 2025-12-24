-- ============================================================
-- إضافة حقول العميل المهم
-- ============================================================

-- إضافة حقل نوع العميل
ALTER TABLE clients ADD COLUMN IF NOT EXISTS client_type VARCHAR(20) DEFAULT 'quick' CHECK (client_type IN ('quick', 'important'));

-- إضافة حقول البيانات الأساسية للعميل المهم
ALTER TABLE clients ADD COLUMN IF NOT EXISTS important_data JSONB DEFAULT '{}'::jsonb;

-- إنشاء فهرس للبحث في البيانات
CREATE INDEX IF NOT EXISTS idx_clients_client_type ON clients(client_type);
CREATE INDEX IF NOT EXISTS idx_clients_important_data ON clients USING GIN (important_data);

-- تعليق على الحقول
COMMENT ON COLUMN clients.client_type IS 'نوع العميل: quick (سريع) أو important (مهم)';
COMMENT ON COLUMN clients.important_data IS 'بيانات العميل المهم بصيغة JSON تحتوي على جميع الحقول الإضافية';
