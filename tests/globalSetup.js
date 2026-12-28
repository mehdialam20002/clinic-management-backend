require('./setupEnv');
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
module.exports = async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT),
    user: process.env.DB_USER, password: process.env.DB_PASSWORD, multipleStatements: true,
  });
  const db = process.env.DB_NAME;
  await conn.query(`DROP DATABASE IF EXISTS \`${db}\``);
  await conn.query(`CREATE DATABASE \`${db}\` CHARACTER SET utf8mb4`);
  await conn.query(`USE \`${db}\``);
  let sql = fs.readFileSync(path.join(__dirname, '..', 'database', 'schema.sql'), 'utf8');
  sql = sql.replace(/CREATE DATABASE[^;]+;/i, '').replace(/USE\s+\w+;/i, '');
  await conn.query(sql);
  await conn.end();
  fs.mkdirSync(process.env.UPLOAD_DIR, { recursive: true });
};
