import { pool } from './index';

export async function saveWebhookLog(provider: string, payload: any) {
  const result = await pool.query(
    `INSERT INTO webhook_log (provider, payload) VALUES ($1, $2) RETURNING id`,
    [provider, payload]
  );

  return result.rows[0].id as string;
}
