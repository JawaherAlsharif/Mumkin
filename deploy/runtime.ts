// Runs before the backend starts.
import fs from 'fs';
import { connectionOptions } from './db-config';
import { track } from './background';

process.env.TZ = 'Asia/Riyadh';

const db = connectionOptions();
process.env.DB_HOST = db.host;
process.env.DB_PORT = String(db.port);
process.env.DB_USER = db.user;
process.env.DB_PASSWORD = db.password;
process.env.DB_NAME = db.database;

const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
if (!process.env.FRONTEND_URL && domain) {
  process.env.FRONTEND_URL = `https://${domain}/Prototype`;
}

// Only /tmp is writable on Vercel
const workDir = '/tmp/mumkin';
fs.mkdirSync(workDir, { recursive: true });
process.chdir(workDir);

// Same packages the backend uses
const mysql = require('../backend/node_modules/mysql2/promise');
const nodemailer = require('../backend/node_modules/nodemailer');

// Database: TLS and Riyadh time
const createPool = mysql.createPool;
mysql.createPool = (options: object) => {
  const pool = createPool({
    ...options,
    ssl: db.ssl,
    connectionLimit: 5,
    maxIdle: 2,
    idleTimeout: 20000,
    enableKeepAlive: true,
  });
  pool.pool.on('connection', (conn: any) => conn.query("SET time_zone = '+03:00'"));

  for (const name of ['query', 'execute']) {
    const original = pool[name].bind(pool);
    pool[name] = (...args: unknown[]) => track(original(...args));
  }
  const getConnection = pool.getConnection.bind(pool);
  pool.getConnection = async () => {
    const conn = await getConnection();
    let done: () => void = () => {};
    track(new Promise<void>((resolve) => { done = resolve; }));
    const release = conn.release.bind(conn);
    conn.release = () => { done(); conn.release = release; release(); };
    return conn;
  };
  return pool;
};

// Email: wait for it before the function pauses. Addresses copied from
// Arabic pages can carry invisible direction marks that Gmail rejects.
const INVISIBLE = /[\u200B\u200E\u200F\u061C\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const createTransport = nodemailer.createTransport;
nodemailer.createTransport = (...args: unknown[]) => {
  const transport = createTransport(...args);
  const sendMail = transport.sendMail.bind(transport);
  transport.sendMail = (mail: any, ...rest: unknown[]) => {
    const to = typeof mail?.to === 'string' ? mail.to.replace(INVISIBLE, '') : mail?.to;
    return track(sendMail({ ...mail, to }, ...rest));
  };
  return transport;
};

// Uploads: read Arabic file names correctly
const multerPath = require.resolve('../backend/node_modules/multer');
const multer = require(multerPath);
require.cache[multerPath]!.exports = Object.assign(
  (options: object = {}) => multer({ ...options, defParamCharset: 'utf8' }),
  multer,
);
