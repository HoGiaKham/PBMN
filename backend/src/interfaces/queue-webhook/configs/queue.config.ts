import { RegisterQueueOptions } from "@nestjs/bullmq";
import {
  QUEUES,
  WEBHOOK_QUEUE_CONNECTION,
} from "src/shared/value-objects/queue.constants";

export const FACEBOOK_QUEUE_CONFIG: RegisterQueueOptions = {
  name: QUEUES.FACEBOOK_WEBHOOK,
  configKey: WEBHOOK_QUEUE_CONNECTION,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: true,
  },
  streams: { events: { maxLen: 1000 } },
};

export const SHIPPING_QUEUE_CONFIG: RegisterQueueOptions = {
  name: QUEUES.SHIPPING_WEBHOOK,
  configKey: WEBHOOK_QUEUE_CONNECTION,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: true,
  },
  streams: { events: { maxLen: 1000 } },
};

export const LADI_PAGE_QUEUE_CONFIG: RegisterQueueOptions = {
  name: QUEUES.LADI_PAGE_WEBHOOK,
  configKey: WEBHOOK_QUEUE_CONNECTION,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: true,
  },
  streams: { events: { maxLen: 1000 } },
};

export const QueueConfigs = [
  FACEBOOK_QUEUE_CONFIG,
  SHIPPING_QUEUE_CONFIG,
  LADI_PAGE_QUEUE_CONFIG,
] satisfies RegisterQueueOptions[];
