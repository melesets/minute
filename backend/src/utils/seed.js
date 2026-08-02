const fs = require('fs');
const path = require('path');
const db = require('../config/database');

async function runSeed() {
  const client = await db.pool.connect();
  try {
    const seedPath = path.join(__dirname, '../../../database/seed.sql');
    const sql = fs.readFileSync(seedPath, 'utf8');
    
    console.log('Running seed script...');
    await client.query(sql);
    console.log('Seed completed successfully.');
  } catch (err) {
    console.error('Error running seed:', err);
  } finally {
    client.release();
    process.exit(0);
  }
}

runSeed();
