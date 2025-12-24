-- ============================================================
-- إنشاء جدول المصروفات (Expenses)
-- ============================================================
-- انسخ والصق في Supabase SQL Editor
-- ============================================================

-- إنشاء جدول المصروفات
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    expense_date DATE NOT NULL,
    category TEXT NOT NULL CHECK (
        category IN (
            'salaries',        -- رواتب
            'rent',           -- إيجار
            'utilities',      -- مرافق (كهرباء، ماء، إنترنت)
            'marketing',      -- تسويق
            'software',       -- برامج واشتراكات
            'equipment',      -- معدات
            'travel',         -- سفر ومواصلات
            'office',         -- مصاريف مكتبية
            'maintenance',    -- صيانة
            'other'          -- أخرى
        )
    ),
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    currency TEXT DEFAULT 'USD' CHECK (currency IN ('USD', 'EUR', 'EGP', 'SAR')),
    description TEXT,
    notes TEXT,
    attachment_url TEXT,
    created_by TEXT REFERENCES users(uid) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- إنشاء Indexes
CREATE INDEX IF NOT EXISTS idx_expenses_expense_date ON expenses(expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
CREATE INDEX IF NOT EXISTS idx_expenses_created_by ON expenses(created_by);
CREATE INDEX IF NOT EXISTS idx_expenses_created_at ON expenses(created_at DESC);

-- Enable RLS
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Admins can do everything
CREATE POLICY "Admins can view all expenses"
    ON expenses FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users
            WHERE users.uid = auth.uid()
            AND users.role = 'admin'
        )
    );

CREATE POLICY "Admins can insert expenses"
    ON expenses FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users
            WHERE users.uid = auth.uid()
            AND users.role = 'admin'
        )
    );

CREATE POLICY "Admins can update expenses"
    ON expenses FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users
            WHERE users.uid = auth.uid()
            AND users.role = 'admin'
        )
    );

CREATE POLICY "Admins can delete expenses"
    ON expenses FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users
            WHERE users.uid = auth.uid()
            AND users.role = 'admin'
        )
    );

-- Trigger لتحديث updated_at
CREATE OR REPLACE FUNCTION update_expenses_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER expenses_updated_at
    BEFORE UPDATE ON expenses
    FOR EACH ROW
    EXECUTE FUNCTION update_expenses_updated_at();

-- إنشاء View للمصروفات مع بيانات المستخدم
CREATE OR REPLACE VIEW expenses_with_user AS
SELECT
    e.*,
    u.full_name AS creator_name,
    u.email AS creator_email
FROM expenses e
LEFT JOIN users u ON e.created_by = u.uid
ORDER BY e.expense_date DESC, e.created_at DESC;

COMMENT ON VIEW expenses_with_user IS 'المصروفات مع بيانات المستخدم الذي أضافها';

-- إنشاء Storage Bucket للمرفقات (إذا لم يكن موجوداً)
INSERT INTO storage.buckets (id, name, public)
VALUES ('expenses', 'expenses', false)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies
CREATE POLICY "Admins can upload expense attachments"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'expenses' AND
        EXISTS (
            SELECT 1 FROM users
            WHERE users.uid = auth.uid()
            AND users.role = 'admin'
        )
    );

CREATE POLICY "Admins can view expense attachments"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'expenses' AND
        EXISTS (
            SELECT 1 FROM users
            WHERE users.uid = auth.uid()
            AND users.role = 'admin'
        )
    );

CREATE POLICY "Admins can delete expense attachments"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'expenses' AND
        EXISTS (
            SELECT 1 FROM users
            WHERE users.uid = auth.uid()
            AND users.role = 'admin'
        )
    );

-- Function لحساب إجمالي المصروفات
CREATE OR REPLACE FUNCTION get_total_expenses(
    p_start_date DATE DEFAULT NULL,
    p_end_date DATE DEFAULT NULL,
    p_currency TEXT DEFAULT 'USD'
)
RETURNS DECIMAL(10, 2) AS $$
BEGIN
    RETURN COALESCE(
        (
            SELECT SUM(amount)
            FROM expenses
            WHERE currency = p_currency
            AND (p_start_date IS NULL OR expense_date >= p_start_date)
            AND (p_end_date IS NULL OR expense_date <= p_end_date)
        ),
        0
    );
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_total_expenses IS 'حساب إجمالي المصروفات خلال فترة محددة';

-- Function لحساب إجمالي الإيرادات من الفواتير المُوافق عليها
CREATE OR REPLACE FUNCTION get_total_revenue(
    p_start_date DATE DEFAULT NULL,
    p_end_date DATE DEFAULT NULL,
    p_currency TEXT DEFAULT 'USD'
)
RETURNS DECIMAL(10, 2) AS $$
BEGIN
    RETURN COALESCE(
        (
            SELECT SUM(total_amount)
            FROM client_invoices
            WHERE currency = p_currency
            AND approval_status = 'approved'
            AND (p_start_date IS NULL OR invoice_date::DATE >= p_start_date)
            AND (p_end_date IS NULL OR invoice_date::DATE <= p_end_date)
        ),
        0
    );
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_total_revenue IS 'حساب إجمالي الإيرادات من الفواتير المُوافق عليها';

-- View للملخص المالي
CREATE OR REPLACE VIEW financial_summary AS
SELECT
    get_total_revenue() AS total_revenue_usd,
    get_total_expenses() AS total_expenses_usd,
    (get_total_revenue() - get_total_expenses()) AS net_profit_usd,
    (
        SELECT COUNT(*)
        FROM client_invoices
        WHERE approval_status = 'approved'
    ) AS total_approved_invoices,
    (
        SELECT COUNT(*)
        FROM expenses
    ) AS total_expenses_count;

COMMENT ON VIEW financial_summary IS 'ملخص مالي شامل';

-- التحقق من النتيجة
SELECT 'Table created successfully!' AS status;
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' AND table_name = 'expenses';

-- ============================================================
-- ✅ النتيجة المتوقعة:
-- ============================================================
-- 1. ✅ جدول expenses
-- 2. ✅ Indexes للبحث السريع
-- 3. ✅ RLS Policies (Admin only)
-- 4. ✅ Trigger لـ updated_at
-- 5. ✅ View: expenses_with_user
-- 6. ✅ View: financial_summary
-- 7. ✅ Functions: get_total_expenses, get_total_revenue
-- 8. ✅ Storage Bucket: expenses
-- ============================================================
