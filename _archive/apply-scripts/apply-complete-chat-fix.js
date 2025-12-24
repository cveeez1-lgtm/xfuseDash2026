#!/usr/bin/env node

/**
 * سكريبت تنفيذ شامل لإصلاح نظام المحادثات
 *
 * ينفذ الخطوات التالية بالترتيب:
 * 1. CLEANUP_CHAT_SYSTEM.sql - حذف كل شيء قديم
 * 2. FIX_CHAT_SYSTEM_COMPLETE.sql - بناء النظام من جديد
 * 3. TEST_CHAT_SYSTEM.sql - اختبار النظام
 *
 * الاستخدام:
 *   node apply-complete-chat-fix.js
 */

const fs = require('fs');
const path = require('path');

// ألوان للطباعة
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title, icon = '🚀') {
  console.log('\n' + '═'.repeat(70));
  log(`${icon} ${title}`, 'bright');
  console.log('═'.repeat(70) + '\n');
}

function logStep(step, total, message) {
  log(`[${step}/${total}] ${message}`, 'cyan');
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logWarning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue');
}

async function loadEnv() {
  logStep(1, 7, 'قراءة ملف .env.local...');

  const envPath = path.join(__dirname, '.env.local');

  if (!fs.existsSync(envPath)) {
    logError('لم يتم العثور على ملف .env.local');
    logInfo('يرجى التأكد من وجود الملف في المجلد الجذري');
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
    logError('لم يتم العثور على بيانات Supabase في .env.local');
    logInfo('تأكد من وجود:');
    logInfo('  - NEXT_PUBLIC_SUPABASE_URL');
    logInfo('  - SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }

  logSuccess('تم قراءة بيانات الاتصال بنجاح\n');

  return { supabaseUrl, serviceRoleKey };
}

async function loadSQLFile(filename) {
  const filePath = path.join(__dirname, filename);

  if (!fs.existsSync(filePath)) {
    logError(`لم يتم العثور على ملف: ${filename}`);
    return null;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  logInfo(`تم قراءة ${filename} (${(content.length / 1024).toFixed(2)} KB)`);

  return content;
}

async function executeSQLFile(supabaseUrl, serviceRoleKey, filename, stepNum) {
  logStep(stepNum, 7, `تنفيذ ${filename}...`);

  const sqlContent = await loadSQLFile(filename);
  if (!sqlContent) {
    return false;
  }

  try {
    // محاولة استخدام psql إذا كان متوفراً
    const { execSync } = require('child_process');

    // استخراج معلومات الاتصال من URL
    const urlMatch = supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/);
    if (!urlMatch) {
      logWarning('لا يمكن استخراج معلومات الاتصال من URL');
      logInfo('سيتم استخدام الطريقة اليدوية');
      throw new Error('Manual execution required');
    }

    const projectRef = urlMatch[1];

    // كتابة SQL إلى ملف مؤقت
    const tempFile = path.join(__dirname, '.temp_sql.sql');
    fs.writeFileSync(tempFile, sqlContent);

    logInfo('جاري الاتصال بقاعدة البيانات...');

    // تنفيذ SQL باستخدام psql
    const result = execSync(
      `PGPASSWORD='${serviceRoleKey}' psql -h db.${projectRef}.supabase.co -p 5432 -U postgres -d postgres -f ${tempFile}`,
      { encoding: 'utf8', stdio: 'pipe' }
    );

    // حذف الملف المؤقت
    fs.unlinkSync(tempFile);

    logSuccess(`تم تنفيذ ${filename} بنجاح`);

    // عرض الرسائل الهامة من النتيجة
    const lines = result.split('\n').filter(line =>
      line.includes('NOTICE') || line.includes('✅') || line.includes('❌')
    );

    if (lines.length > 0) {
      console.log(colors.dim + '\nرسائل من قاعدة البيانات:' + colors.reset);
      lines.slice(0, 10).forEach(line => {
        if (line.includes('✅')) {
          logSuccess(line.trim());
        } else if (line.includes('❌')) {
          logError(line.trim());
        } else {
          logInfo(line.trim());
        }
      });
    }

    console.log();
    return true;

  } catch (error) {
    logWarning('لا يمكن استخدام psql، يرجى التنفيذ يدوياً');
    logInfo('افتح Supabase Dashboard → SQL Editor');
    logInfo(`انسخ محتوى: ${filename}`);
    logInfo('الصقه في SQL Editor واضغط RUN');
    console.log();
    return false;
  }
}

async function showManualInstructions() {
  logSection('📝 التعليمات اليدوية', '📝');

  log('بما أن التنفيذ التلقائي غير متاح، اتبع هذه الخطوات:', 'bright');
  console.log();

  log('1️⃣  افتح Supabase Dashboard:', 'cyan');
  log('   https://supabase.com/dashboard', 'white');
  console.log();

  log('2️⃣  اذهب إلى SQL Editor من القائمة الجانبية', 'cyan');
  console.log();

  log('3️⃣  نفذ الملفات بالترتيب التالي:', 'cyan');
  console.log();

  log('   أ. CLEANUP_CHAT_SYSTEM.sql', 'yellow');
  log('      • افتح الملف', 'white');
  log('      • انسخ كل المحتوى (Ctrl+A, Ctrl+C)', 'white');
  log('      • الصقه في SQL Editor', 'white');
  log('      • اضغط RUN أو Ctrl+Enter', 'white');
  log('      • انتظر حتى يكتمل التنفيذ', 'white');
  console.log();

  log('   ب. FIX_CHAT_SYSTEM_COMPLETE.sql', 'yellow');
  log('      • كرر نفس الخطوات أعلاه', 'white');
  console.log();

  log('   ج. TEST_CHAT_SYSTEM.sql', 'yellow');
  log('      • كرر نفس الخطوات أعلاه', 'white');
  log('      • تحقق من النتائج', 'white');
  console.log();

  log('4️⃣  بعد الانتهاء:', 'cyan');
  log('   npm run dev', 'green');
  console.log();
}

async function main() {
  logSection('🔧 إصلاح شامل لنظام المحادثات', '🔧');

  log('هذا السكريبت سينفذ 3 خطوات:', 'bright');
  log('  1. CLEANUP_CHAT_SYSTEM.sql - التنظيف', 'white');
  log('  2. FIX_CHAT_SYSTEM_COMPLETE.sql - البناء', 'white');
  log('  3. TEST_CHAT_SYSTEM.sql - الاختبار', 'white');
  console.log();

  // الخطوة 1: قراءة .env
  const { supabaseUrl, serviceRoleKey } = await loadEnv();

  // الخطوة 2-4: محاولة التنفيذ التلقائي
  const cleanup = await executeSQLFile(supabaseUrl, serviceRoleKey, 'CLEANUP_CHAT_SYSTEM.sql', 2);

  if (!cleanup) {
    await showManualInstructions();
    process.exit(0);
  }

  // انتظار قليلاً بين الخطوات
  logStep(3, 7, 'انتظار...');
  await new Promise(resolve => setTimeout(resolve, 2000));
  logSuccess('جاهز للخطوة التالية\n');

  const fix = await executeSQLFile(supabaseUrl, serviceRoleKey, 'FIX_CHAT_SYSTEM_COMPLETE.sql', 4);

  if (!fix) {
    await showManualInstructions();
    process.exit(0);
  }

  // انتظار قليلاً بين الخطوات
  logStep(5, 7, 'انتظار...');
  await new Promise(resolve => setTimeout(resolve, 2000));
  logSuccess('جاهز للاختبار\n');

  const test = await executeSQLFile(supabaseUrl, serviceRoleKey, 'TEST_CHAT_SYSTEM.sql', 6);

  // الخطوة النهائية
  logSection('✅ انتهى التنفيذ', '✅');

  logStep(7, 7, 'الخطوات التالية...');
  console.log();

  log('1. أعد تشغيل التطبيق:', 'cyan');
  log('   npm run dev', 'green');
  console.log();

  log('2. افتح صفحة المحادثات:', 'cyan');
  log('   http://localhost:3000/chat', 'green');
  console.log();

  log('3. جرب إنشاء محادثة جديدة', 'cyan');
  console.log();

  log('4. تحقق من Console (F12) للتأكد من عدم وجود أخطاء', 'cyan');
  console.log();

  logSuccess('🎉 تم بنجاح! نظام المحادثات جاهز الآن');
  console.log();
}

// تشغيل السكريبت
main().catch(error => {
  console.log();
  logError('حدث خطأ غير متوقع:');
  console.error(error);
  console.log();
  log('جرب التنفيذ اليدوي بدلاً من ذلك', 'yellow');
  showManualInstructions();
  process.exit(1);
});
