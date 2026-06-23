const { Client } = require('pg');

const DB_PASSWORD = '3wY6lZwQAnNtchau';
const PROJECT_REF = 'eztqmtldgoxcxawtqaoe';

const regions = [
  'us-east-1',
  'us-east-2',
  'us-west-1',
  'us-west-2',
  'eu-west-1',
  'eu-west-2',
  'eu-west-3',
  'eu-central-1',
  'ap-southeast-1',
  'ap-southeast-2',
  'ap-northeast-1',
  'ap-northeast-2',
  'ap-northeast-3',
  'ap-south-1',
  'ca-central-1',
  'sa-east-1'
];

async function checkRegion(region) {
  const host = `aws-0-${region}.pooler.supabase.com`;
  const client = new Client({
    host,
    port: 6543,
    database: 'postgres',
    user: `postgres.${PROJECT_REF}`,
    password: DB_PASSWORD,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 5000,
  });

  try {
    await client.connect();
    console.log(`\n>>> SUCCESS: Project found in region [${region}]!`);
    await client.end();
    return region;
  } catch (err) {
    if (err.message.includes('tenant/user') && err.message.includes('not found')) {
      // Tenant not in this region's pooler
      process.stdout.write(`.`);
    } else {
      console.log(`\nRegion [${region}] returned error:`, err.message);
      // If it's a password error or connection success, it means we found the right region but auth failed
      if (err.message.includes('password authentication failed') || err.message.includes('database') || err.message.includes('auth')) {
        console.log(`>>> This is likely the correct region: [${region}] (auth error: ${err.message})`);
        try { await client.end(); } catch(e){}
        return region;
      }
    }
  }
  return null;
}

async function find() {
  console.log(`Scanning regions for project ${PROJECT_REF}...`);
  for (const region of regions) {
    const found = await checkRegion(region);
    if (found) {
      console.log(`\nFound matching pooler region: ${found}`);
      process.exit(0);
    }
  }
  console.log('\nScan complete. No region succeeded.');
}

find();
