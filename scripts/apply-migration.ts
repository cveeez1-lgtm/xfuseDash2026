/**
 * Script to apply a specific migration to Supabase
 * Run with: npx tsx scripts/apply-migration.ts <migration-file>
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function applyMigration(migrationFile: string) {
  console.log('🚀 Applying migration...\n');

  try {
    // Read migration file
    const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', migrationFile);

    if (!fs.existsSync(migrationPath)) {
      console.error(`❌ Migration file not found: ${migrationPath}`);
      process.exit(1);
    }

    const sql = fs.readFileSync(migrationPath, 'utf-8');

    console.log(`📄 Reading migration: ${migrationFile}`);
    console.log(`📝 SQL:\n${sql}\n`);

    // Execute migration
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
      // Try direct execution if exec_sql function doesn't exist
      console.log('⚠️  Trying direct execution...');

      // Split SQL by semicolons and execute each statement
      const statements = sql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--'));

      for (const statement of statements) {
        const { error: execError } = await supabase.rpc('exec_sql', {
          query: statement
        });

        if (execError) {
          console.error(`❌ Error executing statement:\n${statement}\n`);
          throw execError;
        }
      }
    }

    console.log('✅ Migration applied successfully!\n');

  } catch (error: any) {
    console.error('\n❌ Error applying migration:', error.message);
    console.error('\n⚠️  Please apply this migration manually in Supabase SQL Editor:');
    console.error(`   https://app.supabase.com/project/${supabaseUrl.split('.')[0].split('//')[1]}/sql\n`);
    process.exit(1);
  }
}

// Get migration file from command line argument
const migrationFile = process.argv[2];

if (!migrationFile) {
  console.error('❌ Please provide a migration file name');
  console.error('Usage: npx tsx scripts/apply-migration.ts <migration-file>');
  console.error('Example: npx tsx scripts/apply-migration.ts 008_fix_users_insert_policy.sql');
  process.exit(1);
}

applyMigration(migrationFile);
