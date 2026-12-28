require('dotenv').config();
const app = require('./src/app');
const { pool } = require('./src/config/database');
const PORT = process.env.PORT || 5000;
async function start() {
  await pool.query('SELECT 1');
  console.log('MySQL connected');
  app.listen(PORT, () => console.log(`Server running on port ${PORT} | Docs: http://localhost:${PORT}/api-docs`));
}
start().catch((err) => { console.error('Failed to start:', err.message); process.exit(1); });
