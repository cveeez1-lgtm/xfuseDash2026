#!/usr/bin/env node

/**
 * سكريبت لتطبيق إصلاح مشكلة Infinite Recursion في نظام المحادثات
 *
 * الاستخدام:
 *   node apply-chat-fix-final.js
 *
 * المتطلبات:
 *   - ملف .env.local يحتوي على NEXT_PUBLIC_SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY
 */

const fs = require('fs');
const path = require('path');

// ألوان للطباعة في Terminal
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(60));
  log(title, 'bright');
  console.log('='.repeat(60));
}

async function main() {
  logSection('🚀 بدء تطبيق إصلاح نظام المحادثات');

  // 1. قراءة ملف .env.local
  log('\n📁 قراءة ملف .env.local...', 'cyan');
  const envPath = path.join(__dirname, '.env.local');

  if (!fs.existsSync(envPath)) {
    log('❌ خطأ: لم يتم العثور على ملف .env.local', 'red');
    log('   يرجى التأكد من وجود الملف في المجلد الجذري', 'yellow');
    process.exit(1);
  }

  const envContent = fs.readFileSync(envPath, 'utf8');
  const envVars = {};

  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
      envVars[match[1].trim()] = match[2].trim();
    }
  });

  const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = envVars.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    log('❌ خطأ: لم يتم العثور على SUPABASE_URL أو SERVICE_ROLE_KEY', 'red');
    log('   تأكد من وجود:', 'yellow');
    log('   - NEXT_PUBLIC_SUPABASE_URL', 'yellow');
    log('   - SUPABASE_SERVICE_ROLE_KEY', 'yellow');
    process.exit(1);
  }

  log('✅ تم قراءة بيانات الاتصال بنجاح', 'green');

  // 2. قراءة ملف SQL
  log('\n📄 قراءة ملف SQL...', 'cyan');
  const sqlPath = path.join(__dirname, 'FIX_CHAT_INFINITE_RECURSION.sql');

  if (!fs.existsSync(sqlPath)) {
    log('❌ خطأ: لم يتم العثور على ملف FIX_CHAT_INFINITE_RECURSION.sql', 'red');
    process.exit(1);
  }

  const sqlContent = fs.readFileSync(sqlPath, 'utf8');
  log('✅ تم قراءة ملف SQL بنجاح', 'green');
  log(`   الحجم: ${(sqlContent.length / 1024).toFixed(2)} KB`, 'blue');

  // 3. تقسيم SQL إلى statements منفصلة
  log('\n🔨 معالجة SQL statements...', 'cyan');
  const statements = sqlContent
    .split(';')
    .map(s => s.trim())
    .filter(s => {
      // تجاهل التعليقات والأسطر الفارغة
      return s &&
             !s.startsWith('--') &&
             !s.startsWith('/*') &&
             s.length > 10;
    });

  log(`✅ تم العثور على ${statements.length} statements`, 'green');

  // 4. تنفيذ SQL statements
  logSection('⚙️  تنفيذ SQL Statements');

  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i];
    const preview = statement.substring(0, 60).replace(/\s+/g, ' ');

    log(`\n[${i + 1}/${statements.length}] ${preview}...`, 'blue');

    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': serviceRoleKey,
          'Authorization': `Bearer ${serviceRoleKey}`,
        },
        body: JSON.stringify({ query: statement + ';' })
      });

      // محاولة بديلة باستخدام query endpoint
      const response2 = await fetch(`${supabaseUrl}/rest/v1/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': serviceRoleKey,
          'Authorization': `Bearer ${serviceRoleKey}`,
          'Prefer': 'return=representation',
        },
        body: JSON.stringify({
          query: statement + ';'
        })
      });

      if (response2.ok) {
        log('  ✅ نجح', 'green');
        successCount++;
      } else {
        const errorText = await response2.text();

        // بعض الأخطاء متوقعة (مثل "already exists")
        if (errorText.includes('already exists') ||
            errorText.includes('does not exist') ||
            errorText.includes('Success')) {
          log('  ⚠️  تحذير (متوقع): ' + errorText.substring(0, 100), 'yellow');
          successCount++;
        } else {
          log('  ❌ فشل: ' + errorText.substring(0, 100), 'red');
          failCount++;
        }
      }
    } catch (error) {
      log(`  ❌ خطأ: ${error.message}`, 'red');
      failCount++;
    }
  }

  // 5. ملخص النتائج
  logSection('📊 ملخص النتائج');
  log(`\nإجمالي Statements: ${statements.length}`, 'blue');
  log(`✅ نجحت: ${successCount}`, 'green');
  log(`❌ فشلت: ${failCount}`, failCount > 0 ? 'red' : 'green');

  // 6. تعليمات ما بعد التطبيق
  logSection('📝 الخطوات التالية');
  log('\n1. أعد تشغيل التطبيق:', 'cyan');
  log('   npm run dev\n', 'bright');

  log('2. افتح صفحة المحادثات:', 'cyan');
  log('   http://localhost:3000/chat\n', 'bright');

  log('3. جرب إنشاء محادثة جديدة', 'cyan');

  log('\n4. تحقق من Console للتأكد من عدم وجود أخطاء\n', 'cyan');

  if (failCount > 0) {
    log('\n⚠️  تحذير: بعض Statements فشلت', 'yellow');
    log('   يمكنك تطبيق SQL يدوياً من خلال:', 'yellow');
    log('   1. Supabase Dashboard → SQL Editor', 'yellow');
    log('   2. نسخ محتوى FIX_CHAT_INFINITE_RECURSION.sql', 'yellow');
    log('   3. لصقه وتنفيذه\n', 'yellow');
  } else {
    log('\n🎉 تم تطبيق الإصلاح بنجاح!', 'green');
  }
}

// تشغيل السكريبت
main().catch(error => {
  log('\n💥 حدث خطأ غير متوقع:', 'red');
  console.error(error);
  process.exit(1);
});
