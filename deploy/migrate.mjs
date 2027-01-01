// Keeps the online database in step with the code.
// First run: creates all tables from backend/dump/schema.sql.
// Later runs: applies new files in backend/migrations numbered above 032, once each.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const mysql = createRequire(path.join(root, 'backend/package.json'))('mysql2/promise');
const { connectionOptions } = createRequire(import.meta.url)('./db-config.js');

const LAST_IN_SCHEMA = 32;

export async function migrate() {
  const { database, ...server } = connectionOptions();
  if (!server.host) throw new Error('DB_HOST is missing in the Vercel settings');
  if (!/^\w+$/.test(database)) throw new Error('DB_NAME may only contain letters, numbers and _');

  const db = await mysql.createConnection({ ...server, multipleStatements: true, charset: 'utf8mb4_unicode_ci' });
  try {
    await db.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await db.query(`USE \`${database}\``);
    const [[lock]] = await db.query("SELECT GET_LOCK('mumkin_migrate', 30) AS ok");
    if (lock.ok !== 1) throw new Error('Another deploy is updating the database, try again');

    await db.query(`CREATE TABLE IF NOT EXISTS deploy_migrations (
      name VARCHAR(190) PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`);
    const [rows] = await db.query('SELECT name FROM deploy_migrations');
    const done = new Set(rows.map((row) => row.name));

    const run = async (name, sql) => {
      console.log(`Database: applying ${name}`);
      try {
        await db.query(sql);
      } catch (err) {
        throw new Error(`${name} failed: ${err.message}`);
      }
      await db.query('INSERT INTO deploy_migrations (name) VALUES (?)', [name]);
    };

    if (!done.has('schema.sql')) {
      const [existing] = await db.query("SHOW TABLES LIKE 'member'");
      if (existing.length > 0) {
        await db.query("INSERT INTO deploy_migrations (name) VALUES ('schema.sql')");
      } else {
        // Never drop anything online
        const schema = fs.readFileSync(path.join(root, 'backend/dump/schema.sql'), 'utf8')
          .replace(/^DROP TABLE.*$/gm, '');
        await run('schema.sql', schema);
      }
    }

    const folder = path.join(root, 'backend/migrations');
    const files = fs.readdirSync(folder)
      .filter((name) => /^\d+_.*\.sql$/.test(name) && Number.parseInt(name, 10) > LAST_IN_SCHEMA)
      .sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10) || a.localeCompare(b));
    for (const name of files) {
      if (!done.has(name)) await run(name, fs.readFileSync(path.join(folder, name), 'utf8'));
    }

    const [[count]] = await db.query(
      'SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = ?', [database]);
    console.log(`Database is up to date (${count.n} tables)`);
    await db.query("SELECT RELEASE_LOCK('mumkin_migrate')");
  } finally {
    await db.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  migrate().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
