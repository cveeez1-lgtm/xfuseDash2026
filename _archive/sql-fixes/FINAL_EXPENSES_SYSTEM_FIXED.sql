-- ============================================================================
-- إعداد نظام المصروفات الكامل - FIXED VERSION
-- ============================================================================
-- هذا الملف محدّث ليعمل مع نوع البيانات الصحيح لـ users.uid (TEXT)
-- قم بنسخ كل المحتوى وتشغيله مرة واحدة في Supabase SQL Editor
-- ============================================================================

-- ----------------------------------------------------------------------------
-- الخطوة 1: إنشاء جدول المصروفات (Expenses Table)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    expense_date DATE NOT NULL,
    category TEXT NOT NULL CHECK (
        category IN (
            'salaries',      -- رواتب
            'rent',          -- إيجار
            'utilities',     -- مرافق (كهرباء، ماء، غاز، إنترنت)
            'marketing',     -- تسويق
            'software',      -- برمجيات وأدوات
            'equipment',     -- معدات
            'travel',        -- سفر ومواصلات
            'office',        -- مصاريف مكتبية
            'maintenance',   -- صيانة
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

-- ----------------------------------------------------------------------------
-- الخطوة 2: إنشاء الـ Indexes لتحسين الأداء
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_expenses_expense_date ON expenses(expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
CREATE INDEX IF NOT EXISTS idx_expenses_created_by ON expenses(created_by);
CREATE INDEX IF NOT EXISTS idx_expenses_created_at ON expenses(created_at DESC);

-- ----------------------------------------------------------------------------
-- الخطوة 3: إنشاء Trigger لتحديث updated_at تلقائياً
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION update_expenses_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_expenses_updated_at ON expenses;
CREATE TRIGGER trigger_update_expenses_updated_at
    BEFORE UPDATE ON expenses
    FOR EACH ROW
    EXECUTE FUNCTION update_expenses_updated_at();

-- ----------------------------------------------------------------------------
-- الخطوة 4: تفعيل Row Level Security (RLS)
-- ----------------------------------------------------------------------------

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- الخطوة 5: إنشاء RLS Policies (Admin فقط يمكنه الوصول)
-- مع تحويل auth.uid() من UUID إلى TEXT ليتوافق مع users.uid
-- ----------------------------------------------------------------------------

-- حذف Policies القديمة إن وجدت
DROP POLICY IF EXISTS "Admins can view all expenses" ON expenses;
DROP POLICY IF EXISTS "Admins can insert expenses" ON expenses;
DROP POLICY IF EXISTS "Admins can update expenses" ON expenses;
DROP POLICY IF EXISTS "Admins can delete expenses" ON expenses;

-- إنشاء Policies جديدة مع التحويل الصحيح لنوع البيانات
CREATE POLICY "Admins can view all expenses"
    ON expenses FOR SELECT
    TO authenticated
    USING (
        auth.uid()::TEXT IN (
            SELECT uid FROM users WHERE role = 'admin'
        )
    );

CREATE POLICY "Admins can insert expenses"
    ON expenses FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid()::TEXT IN (
            SELECT uid FROM users WHERE role = 'admin'
        )
    );

CREATE POLICY "Admins can update expenses"
    ON expenses FOR UPDATE
    TO authenticated
    USING (
        auth.uid()::TEXT IN (
            SELECT uid FROM users WHERE role = 'admin'
        )
    )
    WITH CHECK (
        auth.uid()::TEXT IN (
            SELECT uid FROM users WHERE role = 'admin'
        )
    );

CREATE POLICY "Admins can delete expenses"
    ON expenses FOR DELETE
    TO authenticated
    USING (
        auth.uid()::TEXT IN (
            SELECT uid FROM users WHERE role = 'admin'
        )
    );

-- ----------------------------------------------------------------------------
-- الخطوة 6: إنشاء View للمصروفات مع بيانات المستخدم
-- ----------------------------------------------------------------------------

DROP VIEW IF EXISTS expenses_with_user CASCADE;

CREATE OR REPLACE VIEW expenses_with_user AS
SELECT
    e.id,
    e.expense_date,
    e.category,
    e.amount,
    e.currency,
    e.description,
    e.notes,
    e.attachment_url,
    e.created_by,
    e.created_at,
    e.updated_at,
    u.name AS creator_name,
    u.email AS creator_email,
    u.role AS creator_role
FROM expenses e
LEFT JOIN users u ON e.created_by = u.uid;

-- ----------------------------------------------------------------------------
-- الخطوة 7: إنشاء View للملخص المالي (Financial Summary)
-- ----------------------------------------------------------------------------

DROP VIEW IF EXISTS financial_summary CASCADE;

CREATE OR REPLACE VIEW financial_summary AS
SELECT
    -- إجمالي الإيرادات (من الفواتير المعتمدة فقط)
    COALESCE(
        (
            SELECT SUM(total_amount)
            FROM client_invoices
            WHERE currency = 'USD'
            AND approval_status = 'approved'
        ),
        0
    )::DECIMAL(10, 2) AS total_revenue_usd,

    -- إجمالي المصروفات
    COALESCE(
        (
            SELECT SUM(amount)
            FROM expenses
            WHERE currency = 'USD'
        ),
        0
    )::DECIMAL(10, 2) AS total_expenses_usd,

    -- صافي الربح (الإيرادات - المصروفات)
    (
        COALESCE(
            (
                SELECT SUM(total_amount)
                FROM client_invoices
                WHERE currency = 'USD'
                AND approval_status = 'approved'
            ),
            0
        ) - COALESCE(
            (
                SELECT SUM(amount)
                FROM expenses
                WHERE currency = 'USD'
            ),
            0
        )
    )::DECIMAL(10, 2) AS net_profit_usd,

    -- عدد الفواتير المعتمدة
    (
        SELECT COUNT(*)::INTEGER
        FROM client_invoices
        WHERE approval_status = 'approved'
    ) AS total_approved_invoices,

    -- عدد المصروفات
    (
        SELECT COUNT(*)::INTEGER
        FROM expenses
    ) AS total_expenses_count;

-- ----------------------------------------------------------------------------
-- الخطوة 8: منح الصلاحيات للـ Views
-- ----------------------------------------------------------------------------

GRANT SELECT ON expenses_with_user TO authenticated;
GRANT SELECT ON financial_summary TO authenticated;

-- ============================================================================
-- تم الانتهاء! ✅
-- ============================================================================
--
-- الخطوات التالية:
-- 1. تحقق من أن كل شيء تم تنفيذه بنجاح (يجب أن ترى رسالة Success)
-- 2. اذهب إلى Storage في Supabase وأنشئ bucket اسمه "expenses"
-- 3. جرب النظام في التطبيق!
--
-- للتحقق من أن كل شيء يعمل، جرب هذا الاستعلام:
-- SELECT * FROM financial_summary;
--
-- ============================================================================

COMMENT ON TABLE expenses IS 'جدول المصروفات - يحتوي على جميع مصروفات الشركة';
COMMENT ON VIEW expenses_with_user IS 'عرض المصروفات مع بيانات المستخدم الذي أضافها';
COMMENT ON VIEW financial_summary IS 'ملخص مالي شامل يعرض الإيرادات والمصروفات وصافي الربح';
