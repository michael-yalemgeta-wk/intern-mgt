const { Client } = require('pg');

const DB_PASSWORD = '3wY6lZwQAnNtchau';
const PROJECT_REF = 'eztqmtldgoxcxawtqaoe';

const poolerConfig = {
  host: `aws-0-eu-west-1.pooler.supabase.com`,
  port: 6543,
  database: 'postgres',
  user: `postgres.${PROJECT_REF}`,
  password: DB_PASSWORD,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000,
};

const migrationSql = `
-- Drop NOT NULL from projects.description
ALTER TABLE projects ALTER COLUMN description DROP NOT NULL;

-- Add backend_repo_url to projects if not exists
ALTER TABLE projects ADD COLUMN IF NOT EXISTS backend_repo_url text;
`;

async function migrate() {
  const client = new Client(poolerConfig);
  try {
    console.log('Connecting to Supabase PostgreSQL pooler...');
    await client.connect();
    console.log('Connected successfully. Executing migration SQL...');
    await client.query(migrationSql);
    console.log('MIGRATION SUCCESSFUL! Database schema updated.');
  } catch (err) {
    console.error('\n======================================================');
    console.error('MIGRATION FAILED: Direct connection to DB timed out or was refused.');
    console.error('This is likely due to network port blocks (5432/6543) in your current workspace environment.');
    console.error('------------------------------------------------------');
    console.error('PLEASE MANUALLY RUN THE FOLLOWING SQL IN YOUR SUPABASE SQL EDITOR:');
    console.error('======================================================\n');
    console.error(migrationSql);
    console.error('======================================================\n');
  } finally {
    try {
      await client.end();
    } catch(e){}
  }
}

migrate();
