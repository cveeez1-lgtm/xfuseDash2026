-- إضافة أعمدة لتخزين screenshot الدفع
ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS payment_screenshot_url TEXT,
ADD COLUMN IF NOT EXISTS payment_screenshot_uploaded_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS payment_screenshot_uploaded_by TEXT;

-- إضافة تعليقات
COMMENT ON COLUMN client_invoices.payment_screenshot_url IS 'رابط screenshot إثبات الدفع';
COMMENT ON COLUMN client_invoices.payment_screenshot_uploaded_at IS 'تاريخ رفع screenshot';
COMMENT ON COLUMN client_invoices.payment_screenshot_uploaded_by IS 'من قام برفع screenshot';

-- تحديث Schema Cache
NOTIFY pgrst, 'reload schema';
