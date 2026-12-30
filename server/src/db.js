// Data access entry point. Always pass values as parameters ($1, $2 …), never build SQL from strings (S1).
import { attachDatabasePool } from '@vercel/functions';
import pg from 'pg';
import { config } from './config.js';

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

// A host such as Neon closes idle connections; without a listener that would crash the process.
pool.on('error', (err) => console.error('Idle database connection lost:', err.message));

// On Vercel, close idle connections before the function is suspended. Does nothing elsewhere.
attachDatabasePool(pool);

export const query = (text, params) => pool.query(text, params);

// Runs fn(client) inside BEGIN … COMMIT; any error rolls the whole change back.
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
