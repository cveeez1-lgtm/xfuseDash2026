-- ============================================================
-- نظام إدارة الصفقات والمبالغ المالية للعملاء
-- Client Financial Management System
-- Created: 2025-11-18 (Fixed Version)
-- ============================================================

-- ============================================================
-- 1. جدول صفقات العملاء (Client Deals)
-- ============================================================

CREATE TABLE IF NOT EXISTS client_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,

  -- معلومات الصفقة الأساسية
  deal_name TEXT NOT NULL,
  expected_value DECIMAL(12, 2) NOT NULL DEFAULT 0,
  currency TEXT DEFAULT 'USD',

  -- مراحل الصفقة
  deal_stage TEXT CHECK (
    deal_stage IN ('lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost')
  ),

  -- مرحلة Pipeline (المستخدمة في UI)
  pipeline_stage TEXT NOT NULL DEFAULT 'new' CHECK (
    pipeline_stage IN ('new', 'contacted', 'gathering_info', 'awaiting_info',
                       'proposal_sent', 'negotiation', 'deal_agreed',
                       'active_client', 'completed', 'cancelled')
  ),

  -- احتمالية النجاح والتواريخ
  probability INTEGER DEFAULT 0 CHECK (probability >= 0 AND probability <= 100),
  expected_close_date DATE,
  actual_close_date DATE,

  -- الوصف
  description TEXT,

  -- سبب الرفض (إجباري عند cancelled)
  rejection_reason TEXT,

  -- الملاحظات والمسؤولين
  notes TEXT,
  created_by UUID,
  assigned_to UUID,

  -- التواريخ
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_client_deals_client_id ON client_deals(client_id);
CREATE INDEX IF NOT EXISTS idx_client_deals_stage ON client_deals(deal_stage);
CREATE INDEX IF NOT EXISTS idx_client_deals_pipeline_stage ON client_deals(pipeline_stage);
CREATE INDEX IF NOT EXISTS idx_client_deals_assigned_to ON client_deals(assigned_to);
CREATE INDEX IF NOT EXISTS idx_client_deals_expected_close ON client_deals(expected_close_date);

-- تعليقات
COMMENT ON TABLE client_deals IS 'جدول صفقات العملاء - يحتوي على تفاصيل الصفقات ومراحلها';

-- ============================================================
-- 2. جدول الفواتير (Client Invoices)
-- ============================================================

CREATE TABLE IF NOT EXISTS client_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  deal_id UUID REFERENCES client_deals(id) ON DELETE SET NULL,

  -- معلومات الفاتورة
  invoice_number TEXT NOT NULL UNIQUE,
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL,

  -- المبالغ المالية
  total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  paid_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  remaining_amount DECIMAL(12, 2) GENERATED ALWAYS AS (total_amount - paid_amount) STORED,

  -- حالة الفاتورة
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'partial', 'paid', 'overdue', 'cancelled')
  ),

  -- شروط الدفع والملاحظات
  payment_terms TEXT,
  notes TEXT,
  currency TEXT DEFAULT 'USD',

  -- التواريخ
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES users(id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_client_invoices_client_id ON client_invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_client_invoices_deal_id ON client_invoices(deal_id);
CREATE INDEX IF NOT EXISTS idx_client_invoices_status ON client_invoices(status);
CREATE INDEX IF NOT EXISTS idx_client_invoices_due_date ON client_invoices(due_date);
CREATE INDEX IF NOT EXISTS idx_client_invoices_invoice_number ON client_invoices(invoice_number);

-- تعليقات
COMMENT ON TABLE client_invoices IS 'جدول الفواتير - يحتوي على تفاصيل فواتير العملاء';

-- ============================================================
-- 3. جدول خدمات العميل (Client Services) - قبل invoice_items
-- ============================================================

CREATE TABLE IF NOT EXISTS client_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,

  -- معلومات الخدمة
  service_name TEXT NOT NULL,
  service_category TEXT NOT NULL,
  description TEXT,

  -- السعر والمدة
  price DECIMAL(12, 2) DEFAULT 0,
  duration TEXT,

  -- حالة الخدمة
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'active', 'paused', 'completed', 'cancelled')
  ),

  -- التواريخ
  start_date DATE,
  end_date DATE,

  -- المسؤول عن الخدمة
  assigned_to UUID REFERENCES users(id),
  department TEXT,
  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES users(id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_client_services_client_id ON client_services(client_id);
CREATE INDEX IF NOT EXISTS idx_client_services_status ON client_services(status);
CREATE INDEX IF NOT EXISTS idx_client_services_assigned_to ON client_services(assigned_to);
CREATE INDEX IF NOT EXISTS idx_client_services_category ON client_services(service_category);

-- تعليقات
COMMENT ON TABLE client_services IS 'خدمات العميل - قائمة الخدمات المقدمة لكل عميل';

-- ============================================================
-- 4. جدول بنود الفاتورة (Invoice Items)
-- ============================================================

CREATE TABLE IF NOT EXISTS invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES client_invoices(id) ON DELETE CASCADE,
  service_id UUID REFERENCES client_services(id) ON DELETE SET NULL,

  -- تفاصيل البند
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('ads', 'content', 'design', 'social_media', 'strategy',
                 'video', 'seo', 'email_marketing', 'consulting', 'other')
  ),

  -- الكمية والأسعار
  quantity DECIMAL(10, 2) DEFAULT 1,
  unit_price DECIMAL(12, 2) NOT NULL DEFAULT 0,
  total_price DECIMAL(12, 2) GENERATED ALWAYS AS (quantity * unit_price) STORED,

  -- نسبة من الميزانية
  budget_allocation INTEGER CHECK (budget_allocation >= 0 AND budget_allocation <= 100),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_items_service_id ON invoice_items(service_id);
CREATE INDEX IF NOT EXISTS idx_invoice_items_category ON invoice_items(category);

-- تعليقات
COMMENT ON TABLE invoice_items IS 'بنود الفاتورة - تقسيم المبالغ على الخدمات';

-- ============================================================
-- 5. جدول الدفعات (Invoice Payments)
-- ============================================================

CREATE TABLE IF NOT EXISTS invoice_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES client_invoices(id) ON DELETE CASCADE,

  -- تفاصيل الدفعة
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  amount DECIMAL(12, 2) NOT NULL,

  -- طريقة الدفع
  payment_method TEXT NOT NULL CHECK (
    payment_method IN ('cash', 'bank_transfer', 'check', 'credit_card', 'paypal', 'other')
  ),

  -- رقم المعاملة والمرجع
  transaction_reference TEXT,
  notes TEXT,

  -- من استلم الدفعة
  received_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES users(id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_invoice_payments_invoice_id ON invoice_payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_payments_date ON invoice_payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_invoice_payments_method ON invoice_payments(payment_method);

-- تعليقات
COMMENT ON TABLE invoice_payments IS 'جدول الدفعات - سجل دفعات الفواتير';

-- ============================================================
-- 6. جدول مرفقات الفواتير (Invoice Attachments)
-- ============================================================

CREATE TABLE IF NOT EXISTS invoice_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES client_invoices(id) ON DELETE CASCADE,
  payment_id UUID REFERENCES invoice_payments(id) ON DELETE CASCADE,

  -- تفاصيل الملف
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size BIGINT,

  -- نوع المرفق
  attachment_type TEXT NOT NULL CHECK (
    attachment_type IN ('invoice_copy', 'payment_receipt', 'screenshot',
                        'contract', 'proposal', 'other')
  ),

  -- من رفع الملف
  uploaded_by UUID REFERENCES users(id),
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_invoice_attachments_invoice_id ON invoice_attachments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_attachments_payment_id ON invoice_attachments(payment_id);
CREATE INDEX IF NOT EXISTS idx_invoice_attachments_type ON invoice_attachments(attachment_type);

-- تعليقات
COMMENT ON TABLE invoice_attachments IS 'مرفقات الفواتير - صور وملفات مرتبطة بالفواتير والدفعات';

-- ============================================================
-- 7. جدول تذكيرات الدفع (Payment Reminders)
-- ============================================================

CREATE TABLE IF NOT EXISTS payment_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES client_invoices(id) ON DELETE CASCADE,

  -- تفاصيل التذكير
  reminder_date DATE NOT NULL,
  reminder_type TEXT NOT NULL CHECK (reminder_type IN ('automatic', 'manual')),
  days_before_due INTEGER,

  -- حالة التذكير
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'dismissed')),

  -- تفاصيل الإرسال
  sent_at TIMESTAMPTZ,
  sent_by UUID REFERENCES users(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_payment_reminders_invoice_id ON payment_reminders(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payment_reminders_date ON payment_reminders(reminder_date);
CREATE INDEX IF NOT EXISTS idx_payment_reminders_status ON payment_reminders(status);

-- تعليقات
COMMENT ON TABLE payment_reminders IS 'تذكيرات الدفع - جدولة وإدارة تذكيرات استحقاق الدفعات';

-- ============================================================
-- 8. تحديث جدول العملاء (إضافة حقول جديدة)
-- ============================================================

-- إضافة حقل حالة العميل في Pipeline
ALTER TABLE clients
ADD COLUMN IF NOT EXISTS pipeline_stage TEXT DEFAULT 'new' CHECK (
  pipeline_stage IN ('new', 'contacted', 'gathering_info', 'awaiting_info',
                     'proposal_sent', 'negotiation', 'deal_agreed',
                     'active_client', 'completed', 'cancelled')
);

-- إضافة حقل ملاحظات حالة Pipeline
ALTER TABLE clients
ADD COLUMN IF NOT EXISTS pipeline_notes TEXT;

-- إضافة فهرس
CREATE INDEX IF NOT EXISTS idx_clients_pipeline_stage ON clients(pipeline_stage);

-- تعليق
COMMENT ON COLUMN clients.pipeline_stage IS 'مرحلة العميل في دورة المبيعات';

-- ============================================================
-- 9. RLS Policies (Row Level Security)
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE client_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_reminders ENABLE ROW LEVEL SECURITY;

-- Policies for client_deals
CREATE POLICY "Allow authenticated users to view deals" ON client_deals
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert deals" ON client_deals
FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update deals" ON client_deals
FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to delete deals" ON client_deals
FOR DELETE TO authenticated USING (true);

-- Policies for client_invoices
CREATE POLICY "Allow authenticated users to view invoices" ON client_invoices
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert invoices" ON client_invoices
FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update invoices" ON client_invoices
FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to delete invoices" ON client_invoices
FOR DELETE TO authenticated USING (true);

-- Policies for invoice_items
CREATE POLICY "Allow authenticated users to view invoice items" ON invoice_items
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert invoice items" ON invoice_items
FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update invoice items" ON invoice_items
FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to delete invoice items" ON invoice_items
FOR DELETE TO authenticated USING (true);

-- Policies for invoice_payments
CREATE POLICY "Allow authenticated users to view payments" ON invoice_payments
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert payments" ON invoice_payments
FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update payments" ON invoice_payments
FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to delete payments" ON invoice_payments
FOR DELETE TO authenticated USING (true);

-- Policies for invoice_attachments
CREATE POLICY "Allow authenticated users to view attachments" ON invoice_attachments
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert attachments" ON invoice_attachments
FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update attachments" ON invoice_attachments
FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to delete attachments" ON invoice_attachments
FOR DELETE TO authenticated USING (true);

-- Policies for client_services
CREATE POLICY "Allow authenticated users to view services" ON client_services
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert services" ON client_services
FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update services" ON client_services
FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to delete services" ON client_services
FOR DELETE TO authenticated USING (true);

-- Policies for payment_reminders
CREATE POLICY "Allow authenticated users to view reminders" ON payment_reminders
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert reminders" ON payment_reminders
FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update reminders" ON payment_reminders
FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to delete reminders" ON payment_reminders
FOR DELETE TO authenticated USING (true);

-- ============================================================
-- 10. Storage Bucket for Invoice Attachments
-- ============================================================

-- Create storage bucket for invoice attachments
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'invoice_attachments',
  'invoice_attachments',
  true,
  10485760, -- 10MB
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for invoice_attachments bucket
CREATE POLICY "Allow authenticated users to upload invoice attachments"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'invoice_attachments');

CREATE POLICY "Allow authenticated users to view invoice attachments"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'invoice_attachments');

CREATE POLICY "Allow authenticated users to update invoice attachments"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'invoice_attachments');

CREATE POLICY "Allow authenticated users to delete invoice attachments"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'invoice_attachments');

-- ============================================================
-- 11. Functions and Triggers
-- ============================================================

-- Function to update invoice status based on payments
CREATE OR REPLACE FUNCTION update_invoice_status()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE client_invoices
  SET
    status = CASE
      WHEN paid_amount = 0 THEN 'pending'
      WHEN paid_amount >= total_amount THEN 'paid'
      WHEN paid_amount > 0 AND paid_amount < total_amount THEN 'partial'
      WHEN due_date < CURRENT_DATE AND paid_amount < total_amount THEN 'overdue'
      ELSE status
    END,
    updated_at = NOW()
  WHERE id = NEW.invoice_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update invoice status after payment
CREATE TRIGGER trigger_update_invoice_status
AFTER INSERT OR UPDATE ON invoice_payments
FOR EACH ROW
EXECUTE FUNCTION update_invoice_status();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER trigger_client_deals_updated_at
BEFORE UPDATE ON client_deals
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_client_invoices_updated_at
BEFORE UPDATE ON client_invoices
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_client_services_updated_at
BEFORE UPDATE ON client_services
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- End of Migration
-- ============================================================
