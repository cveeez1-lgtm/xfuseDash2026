const https = require('https');
const fs = require('fs');
const path = require('path');

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function executeSQL(sql) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({ query: sql });
    
    const options = {
      hostname: SUPABASE_URL.replace('https://', '').replace('http://', ''),
      port: 443,
      path: '/rest/v1/rpc/exec_sql',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SERVICE_KEY,
        'Authorization': 'Bearer ' + SERVICE_KEY,
        'Content-Length': Buffer.byteLength(postData)
      }
    };
    
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve({ success: true, data });
        } else {
          resolve({ success: false, error: data });
        }
      });
    });
    
    req.on('error', (error) => {
      resolve({ success: false, error: error.message });
    });
    
    req.write(postData);
    req.end();
  });
}

async function applyMigration() {
  console.log('🚀 تطبيق Migration مباشرة عبر SQL...\n');
  
  const migrationPath = path.join(__dirname, 'supabase/migrations/007_chat_system_fixed.sql');
  const sql = fs.readFileSync(migrationPath, 'utf8');
  
  console.log('📄 قراءة ملف Migration...');
  console.log('   الحجم:', sql.length, 'حرف\n');
  
  console.log('⚠️  ملاحظة: سأستخدم Supabase Dashboard بدلاً من API\n');
  console.log('📋 الخطوات المطلوبة:\n');
  console.log('1. افتح: https://supabase.com/dashboard/project/jpnilzwszqiubxhvqtjt/sql/new');
  console.log('2. انسخ محتوى الملف: supabase/migrations/007_chat_system_fixed.sql');
  console.log('3. الصقه في SQL Editor');
  console.log('4. اضغط "Run" ▶️\n');
  
  console.log('💡 أو يمكنك نسخ هذا SQL مباشرة:\n');
  console.log('='.repeat(70));
  console.log(sql.substring(0, 500) + '\n... (تابع في الملف)\n');
  console.log('='.repeat(70));
}

applyMigration().catch(console.error);
