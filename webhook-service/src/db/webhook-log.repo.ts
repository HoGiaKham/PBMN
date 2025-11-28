import { pool } from "./index";

interface SaveWebhookLogParams {
  source: string;
  payload: any;
  event?: string;
  metadata?: Record<string, any>;
}

export async function saveWebhookLog({
  source,
  payload,
  event,
  metadata,
}: SaveWebhookLogParams) {
  const result = await pool.query(
    `INSERT INTO webhook_log (source, event, payload, metadata)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [source, event ?? null, payload, metadata ?? null],
  );

  return result.rows[0].id as string;
}
