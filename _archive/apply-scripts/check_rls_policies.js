const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkPolicies() {
  console.log('🔒 فحص RLS Policies بالتفصيل...\n');
  
  const tables = ['conversations', 'conversation_participants', 'messages'];
  for (const table of tables) {
    const { data: testData, error: testError } = await supabase
      .from(table)
      .select('id')
      .limit(1);
    
    console.log(`جدول ${table}:`, testError ? '⚠️  ' + testError.message : '✅ يمكن الوصول إليه (service role)');
  }
  
  console.log('\n📝 ملاحظة: service_role يمكنه تجاوز RLS، لذلك النجاح هنا لا يعني أن RLS غير مفعل.');
}

checkPolicies().catch(console.error);
