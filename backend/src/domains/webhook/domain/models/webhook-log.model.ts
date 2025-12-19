export interface WebhookLog {
  id: string;
  source: string;
  event?: string | null;
  payload: Record<string, any>;
  metadata?: Record<string, any> | null;
  createdAt: Date;
  updatedAt: Date;
}


