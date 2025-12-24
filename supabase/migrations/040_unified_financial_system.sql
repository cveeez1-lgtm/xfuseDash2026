-- ============================================================
-- النظام المالي الموحد الشامل
-- Unified Financial Management System
-- Created: 2025-11-19
-- ============================================================

-- ============================================================
-- 1. جدول المصاريف العامة للشركة (Company Expenses)
-- ============================================================

CREATE TABLE IF NOT EXISTS company_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- معلومات المصروف
  expense_name TEXT NOT NULL,
  expense_category TEXT NOT NULL CHECK (
    expense_category IN (
      'rent',              -- إيجار المكتب
      'utilities',         -- فواتير (كهرباء، مياه، إنترنت)
      'equipment',         -- معدات وأجهزة
      'software',          -- برمجيات واشتراكات
      'marketing',         -- تسويق وإعلانات
      'transportation',    -- مواصلات
      'maintenance',       -- صيانة
      'office_supplies',   -- مستلزمات مكتبية
      'legal',            -- قانوني ومحاسبة
      'insurance',        -- تأمينات
      'training',         -- تدريب وتطوير
      'other'             -- أخرى
    )
  ),

  -- المبلغ
  amount DECIMAL(12, 2) NOT NULL,
  currency TEXT DEFAULT 'USD',

  -- التكرار
  is_recurring BOOLEAN DEFAULT false,
  recurring_frequency TEXT CHECK (
    recurring_frequency IS NULL OR
    recurring_frequency IN ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')
  ),

  -- التواريخ
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  paid_date DATE,

  -- الحالة
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'paid', 'overdue', 'cancelled')
  ),

  -- طريقة الدفع
  payment_method TEXT CHECK (
    payment_method IS NULL OR
    payment_method IN ('cash', 'bank_transfer', 'check', 'credit_card', 'other')
  ),

  -- ربط بحساب (إذا كان مرتبط باشتراك)
  account_id BIGINT REFERENCES accounts(id) ON DELETE SET NULL,

  -- معلومات إضافية
  vendor_name TEXT,        -- اسم المورد
  invoice_number TEXT,     -- رقم الفاتورة
  receipt_url TEXT,        -- رابط الإيصال
  notes TEXT,

  -- من أنشأ ووافق
  created_by UUID REFERENCES users(id),
  approved_by UUID REFERENCES users(id),

  -- التواريخ
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_company_expenses_category ON company_expenses(expense_category);
CREATE INDEX IF NOT EXISTS idx_company_expenses_date ON company_expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_company_expenses_status ON company_expenses(status);
CREATE INDEX IF NOT EXISTS idx_company_expenses_account_id ON company_expenses(account_id);

-- Comment
COMMENT ON TABLE company_expenses IS 'جدول المصاريف العامة للشركة - يشمل جميع المصروفات التشغيلية';

-- ============================================================
-- 2. جدول توزيع النسب للموظفين (Employee Percentage Configuration)
-- ============================================================

CREATE TABLE IF NOT EXISTS employee_percentage_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- الدور الوظيفي
  role_name TEXT NOT NULL UNIQUE CHECK (
    role_name IN (
      'moderator',        -- المودريتور
      'follow_up',        -- المتابعة
      'content_writer',   -- كاتب المحتوى
      'creative',         -- الكريتف
      'designer',         -- المصمم
      'market_research',  -- الماركت ريسرش
      'manager'           -- المدير
    )
  ),

  -- النسبة المئوية
  percentage DECIMAL(5, 2) NOT NULL CHECK (percentage >= 0 AND percentage <= 100),

  -- الوصف بالعربي
  role_name_ar TEXT NOT NULL,
  description TEXT,

  -- هل النسبة نشطة
  is_active BOOLEAN DEFAULT true,

  -- التواريخ
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- إدخال النسب الافتراضية
INSERT INTO employee_percentage_config (role_name, role_name_ar, percentage, description) VALUES
('moderator', 'المودريتور', 8.00, 'المسؤول عن رفع العميل على الموقع'),
('follow_up', 'قسم المتابعة', 18.00, 'المسؤول عن متابعة العميل'),
('content_writer', 'كاتب المحتوى', 8.00, 'المسؤول عن كتابة المحتوى'),
('creative', 'الكريتف', 8.00, 'المسؤول عن الأفكار الإبداعية'),
('designer', 'المصمم', 8.00, 'المسؤول عن التصميم'),
('market_research', 'الماركت ريسرش', 10.00, 'المسؤول عن بحث السوق'),
('manager', 'المدير', 40.00, 'الباقي يذهب للمدير')
ON CONFLICT (role_name) DO NOTHING;

COMMENT ON TABLE employee_percentage_config IS 'جدول تحديد نسب الموظفين من إيرادات العملاء';

-- ============================================================
-- 3. جدول تعيين الموظفين للعملاء (Client Team Assignment)
-- ============================================================

CREATE TABLE IF NOT EXISTS client_team_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- العميل
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,

  -- الموظف
  employee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- الدور
  role TEXT NOT NULL CHECK (
    role IN (
      'moderator',
      'follow_up',
      'content_writer',
      'creative',
      'designer',
      'market_research',
      'manager'
    )
  ),

  -- النسبة (يمكن تخصيصها لكل عميل)
  custom_percentage DECIMAL(5, 2),

  -- الحالة
  is_active BOOLEAN DEFAULT true,

  -- تواريخ
  assigned_date DATE DEFAULT CURRENT_DATE,
  removed_date DATE,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Unique constraint لمنع تعيين نفس الموظف لنفس الدور مرتين
  UNIQUE(client_id, role)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_client_team_client_id ON client_team_assignments(client_id);
CREATE INDEX IF NOT EXISTS idx_client_team_employee_id ON client_team_assignments(employee_id);
CREATE INDEX IF NOT EXISTS idx_client_team_role ON client_team_assignments(role);

COMMENT ON TABLE client_team_assignments IS 'جدول تعيين الموظفين للعملاء مع أدوارهم';

-- ============================================================
-- 4. جدول المرتبات المحسوبة (Calculated Salaries)
-- ============================================================

CREATE TABLE IF NOT EXISTS employee_salaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- الموظف
  employee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- الفترة (شهر/سنة)
  month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
  year INTEGER NOT NULL,

  -- العميل والفاتورة المرتبطة
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  invoice_id UUID REFERENCES client_invoices(id) ON DELETE SET NULL,

  -- الدور والنسبة
  role TEXT NOT NULL,
  percentage_used DECIMAL(5, 2) NOT NULL,

  -- المبالغ
  base_amount DECIMAL(12, 2) NOT NULL,    -- المبلغ المدفوع من العميل
  calculated_salary DECIMAL(12, 2) NOT NULL, -- المرتب المحسوب = base_amount * percentage

  -- العملة
  currency TEXT DEFAULT 'USD',

  -- الحالة
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'approved', 'paid', 'cancelled')
  ),

  -- تواريخ
  payment_date DATE,
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMPTZ,

  -- ملاحظات
  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Unique constraint لمنع الحساب المكرر
  UNIQUE(employee_id, client_id, invoice_id, role)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_employee_salaries_employee_id ON employee_salaries(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_salaries_period ON employee_salaries(year, month);
CREATE INDEX IF NOT EXISTS idx_employee_salaries_client_id ON employee_salaries(client_id);
CREATE INDEX IF NOT EXISTS idx_employee_salaries_status ON employee_salaries(status);

COMMENT ON TABLE employee_salaries IS 'جدول المرتبات المحسوبة تلقائياً بناءً على النسب المئوية';

-- ============================================================
-- 5. View: تقرير مالي شامل (Comprehensive Financial Report)
-- ============================================================

-- تقرير الإيرادات الشهرية
CREATE OR REPLACE VIEW monthly_revenue_report AS
SELECT
  DATE_TRUNC('month', invoice_date) AS month,
  EXTRACT(YEAR FROM invoice_date) AS year,
  EXTRACT(MONTH FROM invoice_date) AS month_num,
  COUNT(DISTINCT id) AS total_invoices,
  COUNT(DISTINCT client_id) AS total_clients,
  SUM(total_amount) AS total_revenue,
  SUM(paid_amount) AS total_paid,
  SUM(remaining_amount) AS total_remaining,
  currency
FROM client_invoices
WHERE status != 'cancelled'
GROUP BY DATE_TRUNC('month', invoice_date), EXTRACT(YEAR FROM invoice_date), EXTRACT(MONTH FROM invoice_date), currency
ORDER BY month DESC;

COMMENT ON VIEW monthly_revenue_report IS 'تقرير الإيرادات الشهرية من الفواتير';

-- تقرير المصاريف الشهرية
CREATE OR REPLACE VIEW monthly_expenses_report AS
SELECT
  DATE_TRUNC('month', expense_date) AS month,
  EXTRACT(YEAR FROM expense_date) AS year,
  EXTRACT(MONTH FROM expense_date) AS month_num,
  expense_category,
  COUNT(*) AS total_expenses,
  SUM(amount) AS total_amount,
  currency
FROM company_expenses
WHERE status != 'cancelled'
GROUP BY DATE_TRUNC('month', expense_date), EXTRACT(YEAR FROM expense_date), EXTRACT(MONTH FROM expense_date), expense_category, currency
ORDER BY month DESC, expense_category;

COMMENT ON VIEW monthly_expenses_report IS 'تقرير المصاريف الشهرية حسب الفئة';

-- تقرير المرتبات الشهرية
CREATE OR REPLACE VIEW monthly_salary_report AS
SELECT
  year,
  month,
  role,
  COUNT(DISTINCT employee_id) AS total_employees,
  SUM(calculated_salary) AS total_salaries,
  currency
FROM employee_salaries
WHERE status IN ('approved', 'paid')
GROUP BY year, month, role, currency
ORDER BY year DESC, month DESC;

COMMENT ON VIEW monthly_salary_report IS 'تقرير المرتبات الشهرية حسب الدور';

-- ============================================================
-- 6. Function: حساب المرتبات تلقائياً عند دفع فاتورة
-- ============================================================

CREATE OR REPLACE FUNCTION calculate_employee_salaries_on_payment()
RETURNS TRIGGER AS $$
DECLARE
  v_invoice RECORD;
  v_team RECORD;
  v_config RECORD;
  v_percentage DECIMAL(5, 2);
  v_salary DECIMAL(12, 2);
BEGIN
  -- جلب معلومات الفاتورة
  SELECT * INTO v_invoice
  FROM client_invoices
  WHERE id = NEW.invoice_id;

  -- التحقق من أن الفاتورة مدفوعة بالكامل
  IF v_invoice.status = 'paid' THEN
    -- جلب فريق العمل المعين للعميل
    FOR v_team IN
      SELECT * FROM client_team_assignments
      WHERE client_id = v_invoice.client_id
      AND is_active = true
    LOOP
      -- جلب النسبة (مخصصة أو افتراضية)
      IF v_team.custom_percentage IS NOT NULL THEN
        v_percentage := v_team.custom_percentage;
      ELSE
        SELECT percentage INTO v_percentage
        FROM employee_percentage_config
        WHERE role_name = v_team.role
        AND is_active = true;
      END IF;

      -- حساب المرتب
      v_salary := v_invoice.paid_amount * (v_percentage / 100);

      -- إدخال المرتب (أو تحديثه إذا كان موجود)
      INSERT INTO employee_salaries (
        employee_id,
        month,
        year,
        client_id,
        invoice_id,
        role,
        percentage_used,
        base_amount,
        calculated_salary,
        currency,
        status
      ) VALUES (
        v_team.employee_id,
        EXTRACT(MONTH FROM v_invoice.invoice_date),
        EXTRACT(YEAR FROM v_invoice.invoice_date),
        v_invoice.client_id,
        v_invoice.id,
        v_team.role,
        v_percentage,
        v_invoice.paid_amount,
        v_salary,
        v_invoice.currency,
        'pending'
      )
      ON CONFLICT (employee_id, client_id, invoice_id, role)
      DO UPDATE SET
        calculated_salary = v_salary,
        base_amount = v_invoice.paid_amount,
        percentage_used = v_percentage,
        updated_at = NOW();
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger لحساب المرتبات عند تحديث الدفعات
CREATE TRIGGER trigger_calculate_salaries_on_invoice_update
AFTER UPDATE OF status, paid_amount ON client_invoices
FOR EACH ROW
WHEN (NEW.status = 'paid' AND OLD.status != 'paid')
EXECUTE FUNCTION calculate_employee_salaries_on_payment();

COMMENT ON FUNCTION calculate_employee_salaries_on_payment IS 'حساب مرتبات الموظفين تلقائياً عند دفع الفاتورة بالكامل';

-- ============================================================
-- 7. Function: تقرير مالي شامل (شهري)
-- ============================================================

CREATE OR REPLACE FUNCTION get_comprehensive_financial_report(
  p_year INTEGER,
  p_month INTEGER,
  p_currency TEXT DEFAULT 'USD'
)
RETURNS TABLE(
  category TEXT,
  description TEXT,
  amount DECIMAL(12, 2),
  percentage DECIMAL(5, 2)
) AS $$
DECLARE
  v_total_revenue DECIMAL(12, 2);
  v_total_expenses DECIMAL(12, 2);
  v_total_salaries DECIMAL(12, 2);
  v_total_accounts DECIMAL(12, 2);
  v_net_profit DECIMAL(12, 2);
BEGIN
  -- 1. حساب الإيرادات
  SELECT COALESCE(SUM(paid_amount), 0) INTO v_total_revenue
  FROM client_invoices
  WHERE EXTRACT(YEAR FROM invoice_date) = p_year
  AND EXTRACT(MONTH FROM invoice_date) = p_month
  AND currency = p_currency
  AND status != 'cancelled';

  -- 2. حساب المصاريف العامة
  SELECT COALESCE(SUM(amount), 0) INTO v_total_expenses
  FROM company_expenses
  WHERE EXTRACT(YEAR FROM expense_date) = p_year
  AND EXTRACT(MONTH FROM expense_date) = p_month
  AND currency = p_currency
  AND status != 'cancelled';

  -- 3. حساب المرتبات
  SELECT COALESCE(SUM(calculated_salary), 0) INTO v_total_salaries
  FROM employee_salaries
  WHERE year = p_year
  AND month = p_month
  AND currency = p_currency
  AND status IN ('approved', 'paid');

  -- 4. حساب تكاليف الاشتراكات
  SELECT COALESCE(SUM(subscription_price), 0) INTO v_total_accounts
  FROM accounts
  WHERE subscription_type = 'Paid'
  AND EXTRACT(YEAR FROM created_at) <= p_year
  AND EXTRACT(MONTH FROM created_at) <= p_month;

  -- 5. حساب صافي الربح
  v_net_profit := v_total_revenue - v_total_expenses - v_total_salaries - v_total_accounts;

  -- إرجاع النتائج
  RETURN QUERY
  SELECT 'revenue'::TEXT, 'إجمالي الإيرادات'::TEXT, v_total_revenue, 100.00::DECIMAL(5, 2)
  UNION ALL
  SELECT 'expenses'::TEXT, 'المصاريف العامة'::TEXT, v_total_expenses, CASE WHEN v_total_revenue > 0 THEN (v_total_expenses / v_total_revenue * 100) ELSE 0 END
  UNION ALL
  SELECT 'salaries'::TEXT, 'المرتبات'::TEXT, v_total_salaries, CASE WHEN v_total_revenue > 0 THEN (v_total_salaries / v_total_revenue * 100) ELSE 0 END
  UNION ALL
  SELECT 'accounts'::TEXT, 'تكاليف الاشتراكات'::TEXT, v_total_accounts, CASE WHEN v_total_revenue > 0 THEN (v_total_accounts / v_total_revenue * 100) ELSE 0 END
  UNION ALL
  SELECT 'net_profit'::TEXT, 'صافي الربح'::TEXT, v_net_profit, CASE WHEN v_total_revenue > 0 THEN (v_net_profit / v_total_revenue * 100) ELSE 0 END;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_comprehensive_financial_report IS 'تقرير مالي شامل يشمل الإيرادات والمصاريف والمرتبات وصافي الربح';

-- ============================================================
-- 8. RLS Policies
-- ============================================================

-- Enable RLS
ALTER TABLE company_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_percentage_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_team_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_salaries ENABLE ROW LEVEL SECURITY;

-- Policies for company_expenses
CREATE POLICY "Allow authenticated users to view expenses" ON company_expenses
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert expenses" ON company_expenses
FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update expenses" ON company_expenses
FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to delete expenses" ON company_expenses
FOR DELETE TO authenticated USING (true);

-- Policies for employee_percentage_config
CREATE POLICY "Allow authenticated users to view percentage config" ON employee_percentage_config
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Only admins can modify percentage config" ON employee_percentage_config
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid = auth.uid()
    AND role = 'admin'
  )
);

-- Policies for client_team_assignments
CREATE POLICY "Allow authenticated users to view team assignments" ON client_team_assignments
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to manage team assignments" ON client_team_assignments
FOR ALL TO authenticated USING (true);

-- Policies for employee_salaries
CREATE POLICY "Users can view their own salaries" ON employee_salaries
FOR SELECT TO authenticated
USING (employee_id = auth.uid() OR EXISTS (
  SELECT 1 FROM users WHERE uid = auth.uid() AND role = 'admin'
));

CREATE POLICY "Only admins can manage salaries" ON employee_salaries
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid = auth.uid()
    AND role = 'admin'
  )
);

-- ============================================================
-- 9. Update Triggers for updated_at
-- ============================================================

CREATE TRIGGER trigger_company_expenses_updated_at
BEFORE UPDATE ON company_expenses
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_employee_percentage_config_updated_at
BEFORE UPDATE ON employee_percentage_config
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_client_team_assignments_updated_at
BEFORE UPDATE ON client_team_assignments
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_employee_salaries_updated_at
BEFORE UPDATE ON employee_salaries
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- End of Unified Financial System Migration
-- ============================================================

COMMENT ON SCHEMA public IS 'نظام مالي موحد شامل - إيرادات + مصاريف + مرتبات + تقارير';
