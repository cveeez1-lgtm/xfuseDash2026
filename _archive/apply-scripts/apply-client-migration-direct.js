const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function applyMigration() {
  try {
    console.log('🚀 Adding client_type column...');

    // Check if column exists first
    const { data: checkData, error: checkError } = await supabase
      .from('clients')
      .select('client_type')
      .limit(1);

    if (checkError && checkError.code === '42703') {
      // Column doesn't exist, we need to add it via SQL
      console.log('⚠️  Column does not exist. Adding via raw SQL...');
      console.log('Please run the following SQL in Supabase SQL Editor:');
      console.log('');
      console.log('-- Add client_type column');
      console.log("ALTER TABLE clients ADD COLUMN IF NOT EXISTS client_type VARCHAR(20) DEFAULT 'quick' CHECK (client_type IN ('quick', 'important'));");
      console.log('');
      console.log('-- Add important_data column');
      console.log("ALTER TABLE clients ADD COLUMN IF NOT EXISTS important_data JSONB DEFAULT '{}'::jsonb;");
      console.log('');
      console.log('-- Create indexes');
      console.log('CREATE INDEX IF NOT EXISTS idx_clients_client_type ON clients(client_type);');
      console.log('CREATE INDEX IF NOT EXISTS idx_clients_important_data ON clients USING GIN (important_data);');
      console.log('');
      console.log('✅ Please copy and run this SQL in Supabase Dashboard > SQL Editor');
    } else if (!checkError) {
      console.log('✅ Columns already exist!');
    } else {
      console.error('❌ Error checking columns:', checkError);
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

applyMigration();
