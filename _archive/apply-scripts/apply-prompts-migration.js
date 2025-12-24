const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function applyMigration() {
  console.log('🚀 Applying migration for generated_prompts field...\n');

  try {
    // Step 1: Add column
    console.log('📝 Adding generated_prompts column...');
    const { error: alterError } = await supabase.rpc('exec_sql', {
      query: `ALTER TABLE creative_ideas ADD COLUMN IF NOT EXISTS generated_prompts JSONB DEFAULT '[]'::jsonb;`
    });

    if (alterError) {
      console.error('❌ Error adding column:', alterError);
      // Try direct query
      console.log('⚠️  Trying alternative method...');
      const { error: directError } = await supabase
        .from('creative_ideas')
        .select('generated_prompts')
        .limit(1);

      if (directError && directError.message.includes('column "generated_prompts" does not exist')) {
        console.error('❌ Column does not exist and cannot be added automatically.');
        console.log('\n📋 Please run this SQL manually in Supabase SQL Editor:');
        console.log('--------------------------------------------------');
        console.log(`ALTER TABLE creative_ideas ADD COLUMN generated_prompts JSONB DEFAULT '[]'::jsonb;`);
        console.log(`CREATE INDEX idx_creative_ideas_generated_prompts ON creative_ideas USING gin(generated_prompts);`);
        console.log(`COMMENT ON COLUMN creative_ideas.generated_prompts IS 'برومبتات مولدة بالذكاء الاصطناعي - يحتوي على سجل البرومبتات المولدة (النص، المزود، التاريخ)';`);
        console.log('--------------------------------------------------');
        process.exit(1);
      } else {
        console.log('✅ Column already exists or was added successfully!');
      }
    } else {
      console.log('✅ Column added successfully!');
    }

    // Step 2: Verify column exists
    console.log('\n🔍 Verifying column...');
    const { data, error: selectError } = await supabase
      .from('creative_ideas')
      .select('id, generated_prompts')
      .limit(1);

    if (selectError) {
      console.error('❌ Error verifying column:', selectError);
      console.log('\n📋 Please run this SQL manually in Supabase SQL Editor:');
      console.log('--------------------------------------------------');
      console.log(`ALTER TABLE creative_ideas ADD COLUMN generated_prompts JSONB DEFAULT '[]'::jsonb;`);
      console.log(`CREATE INDEX idx_creative_ideas_generated_prompts ON creative_ideas USING gin(generated_prompts);`);
      console.log(`COMMENT ON COLUMN creative_ideas.generated_prompts IS 'برومبتات مولدة بالذكاء الاصطناعي - يحتوي على سجل البرومبتات المولدة (النص، المزود، التاريخ)';`);
      console.log('--------------------------------------------------');
      process.exit(1);
    }

    console.log('✅ Column verified successfully!');
    console.log('\n✨ Migration completed successfully!');

  } catch (error) {
    console.error('❌ Unexpected error:', error);
    console.log('\n📋 Please run this SQL manually in Supabase SQL Editor:');
    console.log('--------------------------------------------------');
    console.log(`ALTER TABLE creative_ideas ADD COLUMN generated_prompts JSONB DEFAULT '[]'::jsonb;`);
    console.log(`CREATE INDEX idx_creative_ideas_generated_prompts ON creative_ideas USING gin(generated_prompts);`);
    console.log(`COMMENT ON COLUMN creative_ideas.generated_prompts IS 'برومبتات مولدة بالذكاء الاصطناعي - يحتوي على سجل البرومبتات المولدة (النص، المزود، التاريخ)';`);
    console.log('--------------------------------------------------');
    process.exit(1);
  }
}

applyMigration();
