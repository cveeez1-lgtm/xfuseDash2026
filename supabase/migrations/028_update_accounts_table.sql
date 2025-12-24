-- Update accounts table to add new fields
-- Add subscription_price, subscription_duration, and notes columns

ALTER TABLE accounts
ADD COLUMN IF NOT EXISTS subscription_price NUMERIC,
ADD COLUMN IF NOT EXISTS subscription_duration TEXT,
ADD COLUMN IF NOT EXISTS notes TEXT,
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Add update trigger
CREATE OR REPLACE FUNCTION update_accounts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_accounts_updated_at_trigger ON accounts;

CREATE TRIGGER update_accounts_updated_at_trigger
BEFORE UPDATE ON accounts
FOR EACH ROW
EXECUTE FUNCTION update_accounts_updated_at();

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_accounts_department ON accounts(department);
CREATE INDEX IF NOT EXISTS idx_accounts_subscription_type ON accounts(subscription_type);
CREATE INDEX IF NOT EXISTS idx_accounts_created_at ON accounts(created_at DESC);
