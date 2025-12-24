-- =====================================================
-- إصلاح سريع لمشكلة client_deals
-- نسخ هذا الكود مباشرة في Supabase SQL Editor
-- =====================================================

-- 1. احذف الجدول القديم (إذا كان موجوداً)
DROP TABLE IF EXISTS client_deals CASCADE;

-- 2. أنشئ الجدول الجديد (بدون foreign key constraints على created_by)
CREATE TABLE client_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,

  -- معلومات الصفقة
  deal_name TEXT NOT NULL,
  expected_value DECIMAL(12, 2) NOT NULL DEFAULT 0,
  currency TEXT DEFAULT 'USD',

  -- المراحل
  deal_stage TEXT CHECK (
    deal_stage IN ('lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost')
  ),

  pipeline_stage TEXT NOT NULL DEFAULT 'new' CHECK (
    pipeline_stage IN ('new', 'contacted', 'gathering_info', 'awaiting_info',
                       'proposal_sent', 'negotiation', 'deal_agreed',
                       'active_client', 'completed', 'cancelled')
  ),

  -- البيانات الإضافية
  probability INTEGER DEFAULT 0 CHECK (probability >= 0 AND probability <= 100),
  expected_close_date DATE,
  actual_close_date DATE,
  description TEXT,
  rejection_reason TEXT,
  notes TEXT,

  -- المستخدمين (بدون foreign key)
  created_by UUID,
  assigned_to UUID,

  -- التواريخ
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Indexes
CREATE INDEX idx_client_deals_client_id ON client_deals(client_id);
CREATE INDEX idx_client_deals_stage ON client_deals(deal_stage);
CREATE INDEX idx_client_deals_pipeline_stage ON client_deals(pipeline_stage);
CREATE INDEX idx_client_deals_assigned_to ON client_deals(assigned_to);
CREATE INDEX idx_client_deals_expected_close ON client_deals(expected_close_date);

-- 4. RLS Policies
ALTER TABLE client_deals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to view deals"
ON client_deals FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated users to insert deals"
ON client_deals FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update deals"
ON client_deals FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated users to delete deals"
ON client_deals FOR DELETE
TO authenticated
USING (true);

-- 5. Trigger للـ updated_at
CREATE TRIGGER trigger_client_deals_updated_at
BEFORE UPDATE ON client_deals
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- ✅ تم! الآن جرّب إنشاء صفقة
