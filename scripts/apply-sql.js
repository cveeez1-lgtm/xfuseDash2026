// Apply SQL to Supabase directly
const https = require('https');
const fs = require('fs');
const path = require('path');

// Read environment variables
const envContent = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
const url = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.+)/)?.[1]?.trim();
const serviceKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.+)/)?.[1]?.trim();

if (!url || !serviceKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

// Read SQL file
const sqlFile = process.argv[2] || 'fix-tasks-rls.sql';
const sqlPath = path.join(__dirname, '..', 'sql', sqlFile);
const sql = fs.readFileSync(sqlPath, 'utf8');

console.log(`Applying ${sqlFile} to Supabase...`);

// Extract project ref from URL
const projectRef = url.match(/https:\/\/(.+)\.supabase\.co/)?.[1];

const options = {
  hostname: `${projectRef}.supabase.co`,
  port: 443,
  path: '/rest/v1/rpc/exec_sql',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'apikey': serviceKey,
    'Authorization': `Bearer ${serviceKey}`,
    'Prefer': 'return=minimal'
  }
};

// First, let's try using the SQL endpoint directly via postgres
const postData = JSON.stringify({ query: sql });

// Alternative: Use direct SQL via pg_query_execute
const sqlStatements = sql
  .split(';')
  .map(s => s.trim())
  .filter(s => s && !s.startsWith('--'));

async function executeSql() {
  const { createClient } = await import('@supabase/supabase-js');
  
  const supabase = createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  console.log('Connected to Supabase. Executing SQL statements...\n');

  // Execute the full SQL as one block using rpc
  const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });
  
  if (error) {
    // If exec_sql doesn't exist, try alternative approach
    console.log('exec_sql not available, trying direct statements...\n');
    
    // Execute statements one by one (limited functionality)
    for (const statement of sqlStatements) {
      if (statement.toLowerCase().includes('create function') || 
          statement.toLowerCase().includes('create policy') ||
          statement.toLowerCase().includes('drop policy') ||
          statement.toLowerCase().includes('alter table')) {
        console.log(`Statement: ${statement.substring(0, 60)}...`);
        console.log('⚠️  This statement requires SQL Editor in Supabase Dashboard\n');
      }
    }
    
    console.log('\n========================================');
    console.log('⚠️  DDL statements (CREATE, DROP, ALTER) must be run in Supabase SQL Editor');
    console.log('========================================\n');
    console.log('Please copy the SQL from: sql/' + sqlFile);
    console.log('And paste it in: https://supabase.com/dashboard/project/' + projectRef + '/sql/new');
    return;
  }

  console.log('✅ SQL executed successfully!');
}

executeSql().catch(err => {
  console.error('Error:', err.message);
  console.log('\n========================================');
  console.log('Please run the SQL manually in Supabase Dashboard:');
  console.log('https://supabase.com/dashboard/project/' + projectRef + '/sql/new');
  console.log('========================================');
});
