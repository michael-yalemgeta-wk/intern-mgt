const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const DB_PASSWORD = '3wY6lZwQAnNtchau';
const PROJECT_REF = 'eztqmtldgoxcxawtqaoe';

const poolerConfig = {
  host: `aws-0-eu-west-1.pooler.supabase.com`,
  port: 6543,
  database: 'postgres',
  user: `postgres.${PROJECT_REF}`,
  password: DB_PASSWORD,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000,
};

async function runMigration() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  console.log('Read schema.sql successfully. Length:', sql.length);

  let client;
  
  try {
    console.log('Connecting to Supabase Session Pooler in eu-west-1...');
    client = new Client(poolerConfig);
    await client.connect();
    console.log('Connected to database successfully!');
  } catch (err) {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  }

  try {
    console.log('Executing database schema. Please wait...');
    await client.query(sql);
    console.log('Database schema executed successfully! All tables created.');
  } catch (err) {
    console.error('Error executing schema:', err.message);
  } finally {
    await client.end();
    console.log('Database connection closed.');
  }
}

runMigration();
