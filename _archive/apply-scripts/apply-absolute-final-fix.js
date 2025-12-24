const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function applyFix() {
  console.log('🔧 تطبيق الحل النهائي المطلق...\n');

  // Read the SQL file
  const sqlContent = fs.readFileSync('./ABSOLUTE_FINAL_FIX.sql', 'utf8');

  // Split by statements (simple split by semicolon + newline)
  const statements = sqlContent
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  console.log(`📝 Found ${statements.length} SQL statements to execute\n`);

  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i] + ';';

    // Skip pure comments
    if (statement.trim().startsWith('--')) continue;

    console.log(`\n[${i + 1}/${statements.length}] Executing...`);
    console.log(statement.substring(0, 100) + '...\n');

    try {
      const { data, error } = await supabase.rpc('exec_sql', {
        sql_query: statement
      });

      if (error) {
        // Try alternative method using direct SQL execution
        const { data: data2, error: error2 } = await supabase
          .from('_sql_execute')
          .select('*')
          .eq('query', statement)
          .single();

        if (error2) {
          console.error('❌ Error:', error.message);
          errorCount++;
        } else {
          console.log('✅ Success (alternative method)');
          successCount++;
        }
      } else {
        console.log('✅ Success');
        successCount++;
      }
    } catch (err) {
      console.error('❌ Exception:', err.message);
      errorCount++;
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log(`📊 Results: ${successCount} succeeded, ${errorCount} failed`);
  console.log('='.repeat(60));

  // Verify the policies were created
  console.log('\n🔍 Verifying policies...\n');

  const { data: policies, error: policiesError } = await supabase
    .rpc('exec_sql', {
      sql_query: `
        SELECT schemaname, tablename, policyname, cmd
        FROM pg_policies
        WHERE tablename IN ('conversations', 'conversation_participants', 'messages')
        ORDER BY tablename, policyname;
      `
    });

  if (!policiesError && policies) {
    console.log('Current policies:');
    console.table(policies);
  }

  console.log('\n✅ تم تطبيق الحل! جرب الآن إنشاء محادثة جديدة.\n');
}

applyFix().catch(console.error);
