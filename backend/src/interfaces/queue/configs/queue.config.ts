import { RegisterQueueOptions } from "@nestjs/bullmq";
import {
  MAIN_QUEUE_CONNECTION,
  QUEUES,
} from "src/shared/value-objects/queue.constants";

export const FACEBOOK_SYNC_QUEUE_CONFIG: RegisterQueueOptions = {
  name: QUEUES.FACEBOOK_SYNC,
  configKey: MAIN_QUEUE_CONNECTION,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: { count: 1000, age: 7 * 24 * 60 * 60 * 1000 },
    attempts: 3,
    backoff: { type: "exponential", delay: 1000 },
  },
  streams: { events: { maxLen: 1000 } },
};

export const FACEBOOK_QUEUE_CONFIG: RegisterQueueOptions = {
  name: QUEUES.FACEBOOK,
  configKey: MAIN_QUEUE_CONNECTION,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: true,
  },
  streams: { events: { maxLen: 1000 } },
};

export const WORKFLOW_QUEUE_CONFIG: RegisterQueueOptions = {
  name: QUEUES.WORKFLOW,
  configKey: MAIN_QUEUE_CONNECTION,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: true,
  },
  streams: { events: { maxLen: 1000 } },
};

export const REPORT_QUEUE_CONFIG: RegisterQueueOptions = {
  name: QUEUES.REPORT,
  configKey: MAIN_QUEUE_CONNECTION,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: true,
  },
  streams: { events: { maxLen: 1000 } },
};

export const TELESALE_QUEUE_CONFIG: RegisterQueueOptions = {
  name: QUEUES.TELESALE,
  configKey: MAIN_QUEUE_CONNECTION,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: true,
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
  },
  streams: { events: { maxLen: 1000 } },
};

export const NOTIFICATION_QUEUE_CONFIG: RegisterQueueOptions = {
  name: QUEUES.NOTIFICATION,
  configKey: MAIN_QUEUE_CONNECTION,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: true,
    attempts: 3,
    backoff: { type: "exponential", delay: 1000 },
  },
  streams: { events: { maxLen: 1000 } },
};

export const ACCOUNTING_QUEUE_CONFIG: RegisterQueueOptions = {
  name: QUEUES.ACCOUNTING,
  configKey: MAIN_QUEUE_CONNECTION,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: true,
    attempts: 3,
    backoff: { type: "exponential", delay: 1000 },
  },
  streams: { events: { maxLen: 1000 } },
};

export const QueueConfigs = [
  FACEBOOK_SYNC_QUEUE_CONFIG,
  FACEBOOK_QUEUE_CONFIG,
  WORKFLOW_QUEUE_CONFIG,
  REPORT_QUEUE_CONFIG,
  TELESALE_QUEUE_CONFIG,
  NOTIFICATION_QUEUE_CONFIG,
  ACCOUNTING_QUEUE_CONFIG,
] satisfies RegisterQueueOptions[];
