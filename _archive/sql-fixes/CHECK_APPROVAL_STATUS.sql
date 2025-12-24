-- تحقق من وجود العمود approval_status
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'client_invoices'
AND column_name LIKE '%approval%';

-- إذا لم يكن موجوداً، أضفه:
ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS approval_status TEXT DEFAULT 'pending_approval' CHECK (
  approval_status IN ('pending_approval', 'approved', 'rejected')
);

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS approved_by UUID;

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS rejected_by UUID;

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMPTZ;

-- تحديث الفواتير الموجودة
UPDATE client_invoices
SET approval_status = 'pending_approval'
WHERE approval_status IS NULL;

-- تحقق مرة أخرى
SELECT
  invoice_number,
  approval_status,
  status,
  total_amount
FROM client_invoices
LIMIT 5;
