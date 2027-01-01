// Database settings shared by the site and the migration script.
// Accepts DB_* or the TIDB_* names that the TiDB integration adds.
exports.connectionOptions = function () {
  const e = process.env;
  return {
    host: e.DB_HOST || e.TIDB_HOST || '',
    port: Number(e.DB_PORT || e.TIDB_PORT) || 4000,
    user: e.DB_USER || e.TIDB_USER || '',
    password: e.DB_PASSWORD || e.TIDB_PASSWORD || '',
    database: e.DB_NAME || 'mumkin_db',
    ssl: e.DB_SSL === 'off' ? undefined : { minVersion: 'TLSv1.2', rejectUnauthorized: true },
  };
};
