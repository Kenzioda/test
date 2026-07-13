const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function runMigration() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('Connecting to PostgreSQL database...');
    await client.connect();
    console.log('Connected successfully.');

    const sqlFilePath = path.join(__dirname, 'db', 'init.sql');
    console.log(`Reading schema layout from ${sqlFilePath}`);
    const sql = fs.readFileSync(sqlFilePath, 'utf8');

    console.log('Executing database schema creation queries...');
    await client.query(sql);
    console.log('Database tables, constraints, and indexes are fully configured.');

  } catch (error) {
    console.error('Migration failed! Critical setup crash error', error);
  } finally {
    await client.end();
    console.log('Database connection pool released.');
  }
}

runMigration();