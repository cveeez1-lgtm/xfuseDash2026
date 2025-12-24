-- ============================================================================
-- تحديث Financial Summary ليستخدم EGP بدلاً من USD
-- ============================================================================

DROP VIEW IF EXISTS financial_summary CASCADE;

CREATE OR REPLACE VIEW financial_summary AS
SELECT
    -- إجمالي الإيرادات بالجنيه المصري (من جميع الفواتير المعتمدة)
    COALESCE(
        (
            SELECT SUM(
                CASE
                    WHEN currency = 'EGP' THEN total_amount
                    WHEN currency = 'USD' THEN total_amount * 50  -- تحويل من USD لـ EGP
                    WHEN currency = 'EUR' THEN total_amount * 55  -- تحويل من EUR لـ EGP
                    WHEN currency = 'SAR' THEN total_amount * 13  -- تحويل من SAR لـ EGP
                    ELSE total_amount
                END
            )
            FROM client_invoices
            WHERE approval_status = 'approved'
        ),
        0
    )::DECIMAL(15, 2) AS total_revenue_egp,

    -- إجمالي المصروفات بالجنيه المصري
    COALESCE(
        (
            SELECT SUM(
                CASE
                    WHEN currency = 'EGP' THEN amount
                    WHEN currency = 'USD' THEN amount * 50
                    WHEN currency = 'EUR' THEN amount * 55
                    WHEN currency = 'SAR' THEN amount * 13
                    ELSE amount
                END
            )
            FROM expenses
        ),
        0
    )::DECIMAL(15, 2) AS total_expenses_egp,

    -- صافي الربح بالجنيه المصري
    (
        COALESCE(
            (
                SELECT SUM(
                    CASE
                        WHEN currency = 'EGP' THEN total_amount
                        WHEN currency = 'USD' THEN total_amount * 50
                        WHEN currency = 'EUR' THEN total_amount * 55
                        WHEN currency = 'SAR' THEN total_amount * 13
                        ELSE total_amount
                    END
                )
                FROM client_invoices
                WHERE approval_status = 'approved'
            ),
            0
        ) - COALESCE(
            (
                SELECT SUM(
                    CASE
                        WHEN currency = 'EGP' THEN amount
                        WHEN currency = 'USD' THEN amount * 50
                        WHEN currency = 'EUR' THEN amount * 55
                        WHEN currency = 'SAR' THEN amount * 13
                        ELSE amount
                    END
                )
                FROM expenses
            ),
            0
        )
    )::DECIMAL(15, 2) AS net_profit_egp,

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

-- منح الصلاحيات
GRANT SELECT ON financial_summary TO authenticated;

COMMENT ON VIEW financial_summary IS 'ملخص مالي شامل بالجنيه المصري - يعرض الإيرادات والمصروفات وصافي الربح';

-- ============================================================================
-- تم التحديث بنجاح! ✅
-- ============================================================================
-- الآن جميع الحسابات بالجنيه المصري (EGP)
-- يتم تحويل العملات الأخرى تلقائياً:
-- - USD = × 50
-- - EUR = × 55
-- - SAR = × 13
-- ============================================================================
