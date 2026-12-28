require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'clinic', password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });
  const db = process.env.DB_NAME || 'clinic_management';
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${db}\` CHARACTER SET utf8mb4`);
  await conn.query(`USE \`${db}\``);
  const dir = path.join(__dirname, 'migrations');
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    let sql = fs.readFileSync(path.join(dir, file), 'utf8');
    sql = sql.replace(/CREATE DATABASE[^;]+;/i, '').replace(/USE\s+\w+;/i, '');
    await conn.query(sql);
    console.log('Applied', file);
  }
  await conn.end();
  console.log('Migrations complete');
})().catch((e) => { console.error(e.message); process.exit(1); });
