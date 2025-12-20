import dotenv from 'dotenv';
dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4001),

  redis: {
    host: process.env.REDIS_WEBHOOK_HOST!,
    port: Number(process.env.REDIS_WEBHOOK_PORT!),
    password: process.env.REDIS_WEBHOOK_PASSWORD || undefined,
  },

  pg: {
    host: process.env.PG_HOST!,
    port: Number(process.env.PG_PORT!),
    user: process.env.PG_USER!,
    password: process.env.PG_PASSWORD!,
    database: process.env.PG_DB!,
  },

  facebook: {
    verifyToken: process.env.FACEBOOK_VERIFY_TOKEN!,
  },

  ladiPage: {
    webhookUrl: process.env.LADI_PAGE_WEBHOOK_URL || undefined,
  },
};