import { RegisterQueueOptions } from "@nestjs/bullmq";
import { QUEUES } from "src/shared/value-objects/queue.constants";

export const QueueConfigs = [
  {
    name: QUEUES.FACEBOOK_SYNC,
    defaultJobOptions: {
      removeOnComplete: true,
      removeOnFail: { count: 1000, age: 7 * 24 * 60 * 60 * 1000 },
      attempts: 3,
      backoff: { type: "exponential", delay: 1000 },
    },
    streams: { events: { maxLen: 1000 } },
  },
  {
    name: QUEUES.FACEBOOK,
    defaultJobOptions: {
      removeOnComplete: true,
      removeOnFail: true,
    },
    streams: { events: { maxLen: 1000 } },
  },
  {
    name: QUEUES.WORKFLOW,
    defaultJobOptions: {
      removeOnComplete: true,
      removeOnFail: true,
    },
    streams: { events: { maxLen: 1000 } },
  },
  {
    name: QUEUES.REPORT,
    defaultJobOptions: {
      removeOnComplete: true,
      removeOnFail: true,
    },
    streams: { events: { maxLen: 1000 } },
  },
  {
    name: QUEUES.TELESALE,
    defaultJobOptions: {
      removeOnComplete: true,
      removeOnFail: true,
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
    },
    streams: { events: { maxLen: 1000 } },
  },
] satisfies RegisterQueueOptions[];
