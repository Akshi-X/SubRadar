import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;
const cleanConnectionString = connectionString ? connectionString.split('?')[0] : '';

let globalPool = global as typeof globalThis & {
  pgPool?: Pool;
};

const pool =
  globalPool.pgPool ||
  new Pool({
    connectionString: cleanConnectionString,
    ssl: connectionString && !connectionString.includes('localhost') && !connectionString.includes('127.0.0.1')
      ? { rejectUnauthorized: false }
      : false,
    max: 10, // keep pool size small/optimal for serverless API routes
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

if (process.env.NODE_ENV !== 'production') {
  globalPool.pgPool = pool;
}

export async function query(text: string, params?: any[]) {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('[DB Query]', { text: text.substring(0, 100), duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('[DB Query Error]', { text, error });
    throw error;
  }
}

export { pool };
