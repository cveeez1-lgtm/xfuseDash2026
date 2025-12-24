-- ============================================================
-- تصليح View الملخص المالي
-- ============================================================
-- انسخ والصق في Supabase SQL Editor
-- ============================================================

-- حذف الـ View القديم
DROP VIEW IF EXISTS financial_summary;

-- إنشاء View جديد بدون استخدام Functions (لتجنب مشاكل Type Casting)
CREATE OR REPLACE VIEW financial_summary AS
SELECT
    -- إجمالي الإيرادات (الفواتير المُوافق عليها)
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

    -- صافي الربح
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

    -- عدد الفواتير المُوافق عليها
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

COMMENT ON VIEW financial_summary IS 'ملخص مالي شامل';

-- اختبار الـ View
SELECT * FROM financial_summary;

-- ============================================================
-- ✅ النتيجة المتوقعة:
-- ============================================================
-- total_revenue_usd    | الإيرادات من الفواتير المُوافق عليها
-- total_expenses_usd   | إجمالي المصروفات
-- net_profit_usd       | صافي الربح (الإيرادات - المصروفات)
-- total_approved_invoices | عدد الفواتير المُوافق عليها
-- total_expenses_count | عدد المصروفات
-- ============================================================
