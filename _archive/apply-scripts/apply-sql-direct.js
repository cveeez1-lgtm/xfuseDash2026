const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

async function applySQL() {
  console.log('🚀 Applying SQL directly via Supabase Management API...\n');

  const sql = `
    ALTER TABLE creative_ideas
    ADD COLUMN IF NOT EXISTS generated_prompts JSONB DEFAULT '[]'::jsonb;

    CREATE INDEX IF NOT EXISTS idx_creative_ideas_generated_prompts
    ON creative_ideas USING gin(generated_prompts);

    COMMENT ON COLUMN creative_ideas.generated_prompts
    IS 'برومبتات مولدة بالذكاء الاصطناعي - يحتوي على سجل البرومبتات المولدة (النص، المزود، التاريخ)';
  `;

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({ sql })
    });

    if (!response.ok) {
      console.error('❌ Failed to execute SQL:', response.status, response.statusText);
      const text = await response.text();
      console.error('Response:', text);
      console.log('\n📋 Please run this SQL manually in Supabase SQL Editor:');
      console.log('https://app.supabase.com/project/jpnilzwszqiubxhvqtjt/sql');
      console.log('--------------------------------------------------');
      console.log(sql.trim());
      console.log('--------------------------------------------------');
      process.exit(1);
    }

    console.log('✅ SQL executed successfully!');

  } catch (error) {
    console.error('❌ Error:', error);
    console.log('\n📋 Please run this SQL manually in Supabase SQL Editor:');
    console.log('https://app.supabase.com/project/jpnilzwszqiubxhvqtjt/sql');
    console.log('--------------------------------------------------');
    console.log(sql.trim());
    console.log('--------------------------------------------------');
    process.exit(1);
  }
}

applySQL();
