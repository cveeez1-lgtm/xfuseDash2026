-- =====================================================
-- إصلاح شامل لجميع الجداول - حذف Foreign Keys على created_by
-- نسخ والصق هذا الكود كاملاً في Supabase SQL Editor
-- =====================================================

-- 1. حذف جميع الجداول المالية القديمة
DROP TABLE IF EXISTS payment_reminders CASCADE;
DROP TABLE IF EXISTS invoice_attachments CASCADE;
DROP TABLE IF EXISTS invoice_payments CASCADE;
DROP TABLE IF EXISTS invoice_items CASCADE;
DROP TABLE IF EXISTS client_services CASCADE;
DROP TABLE IF EXISTS client_invoices CASCADE;
DROP TABLE IF EXISTS client_deals CASCADE;

-- =====================================================
-- 2. إنشاء جميع الجداول من جديد (بدون Foreign Keys على created_by)
-- =====================================================

-- جدول الصفقات
CREATE TABLE client_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  deal_name TEXT NOT NULL,
  expected_value DECIMAL(12, 2) NOT NULL DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  deal_stage TEXT CHECK (deal_stage IN ('lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost')),
  pipeline_stage TEXT NOT NULL DEFAULT 'new' CHECK (
    pipeline_stage IN ('new', 'contacted', 'gathering_info', 'awaiting_info',
                       'proposal_sent', 'negotiation', 'deal_agreed',
                       'active_client', 'completed', 'cancelled')
  ),
  probability INTEGER DEFAULT 0 CHECK (probability >= 0 AND probability <= 100),
  expected_close_date DATE,
  actual_close_date DATE,
  description TEXT,
  rejection_reason TEXT,
  notes TEXT,
  created_by UUID,
  assigned_to UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_client_deals_client_id ON client_deals(client_id);
CREATE INDEX idx_client_deals_pipeline_stage ON client_deals(pipeline_stage);

-- جدول الفواتير
CREATE TABLE client_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  deal_id UUID REFERENCES client_deals(id) ON DELETE SET NULL,
  invoice_number TEXT NOT NULL UNIQUE,
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL,
  total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  paid_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  remaining_amount DECIMAL(12, 2) GENERATED ALWAYS AS (total_amount - paid_amount) STORED,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'partial', 'paid', 'overdue', 'cancelled')),
  payment_terms TEXT,
  notes TEXT,
  currency TEXT DEFAULT 'USD',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID
);

CREATE INDEX idx_client_invoices_client_id ON client_invoices(client_id);
CREATE INDEX idx_client_invoices_status ON client_invoices(status);

-- جدول الخدمات
CREATE TABLE client_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  service_name TEXT NOT NULL,
  service_category TEXT NOT NULL,
  description TEXT,
  price DECIMAL(12, 2) DEFAULT 0,
  duration TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'paused', 'completed', 'cancelled')),
  start_date DATE,
  end_date DATE,
  assigned_to UUID,
  department TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID
);

CREATE INDEX idx_client_services_client_id ON client_services(client_id);
CREATE INDEX idx_client_services_status ON client_services(status);

-- جدول بنود الفواتير
CREATE TABLE invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES client_invoices(id) ON DELETE CASCADE,
  service_id UUID REFERENCES client_services(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('ads', 'content', 'design', 'social_media', 'strategy', 'video', 'seo', 'email_marketing', 'consulting', 'other')),
  quantity DECIMAL(10, 2) DEFAULT 1,
  unit_price DECIMAL(12, 2) NOT NULL DEFAULT 0,
  total_price DECIMAL(12, 2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  budget_allocation INTEGER CHECK (budget_allocation >= 0 AND budget_allocation <= 100),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_invoice_items_invoice_id ON invoice_items(invoice_id);

-- جدول الدفعات
CREATE TABLE invoice_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES client_invoices(id) ON DELETE CASCADE,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  amount DECIMAL(12, 2) NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'bank_transfer', 'check', 'credit_card', 'paypal', 'other')),
  transaction_reference TEXT,
  notes TEXT,
  received_by UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID
);

CREATE INDEX idx_invoice_payments_invoice_id ON invoice_payments(invoice_id);

-- جدول المرفقات
CREATE TABLE invoice_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES client_invoices(id) ON DELETE CASCADE,
  payment_id UUID REFERENCES invoice_payments(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size BIGINT,
  attachment_type TEXT NOT NULL CHECK (attachment_type IN ('invoice_copy', 'payment_receipt', 'screenshot', 'contract', 'proposal', 'other')),
  uploaded_by UUID,
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT
);

CREATE INDEX idx_invoice_attachments_invoice_id ON invoice_attachments(invoice_id);

-- جدول التذكيرات
CREATE TABLE payment_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES client_invoices(id) ON DELETE CASCADE,
  reminder_date DATE NOT NULL,
  reminder_type TEXT NOT NULL CHECK (reminder_type IN ('automatic', 'manual')),
  days_before_due INTEGER,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'dismissed')),
  sent_at TIMESTAMPTZ,
  sent_by UUID,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_payment_reminders_invoice_id ON payment_reminders(invoice_id);

-- RLS Policies
ALTER TABLE client_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all" ON client_deals FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON client_invoices FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON client_services FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON invoice_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON invoice_payments FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON invoice_attachments FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON payment_reminders FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Triggers
CREATE TRIGGER trigger_client_deals_updated_at BEFORE UPDATE ON client_deals FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_client_invoices_updated_at BEFORE UPDATE ON client_invoices FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_client_services_updated_at BEFORE UPDATE ON client_services FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ✅ تم! جميع الجداول جاهزة
