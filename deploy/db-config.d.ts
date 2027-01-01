export function connectionOptions(): {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  ssl?: { minVersion: string; rejectUnauthorized: boolean };
};
