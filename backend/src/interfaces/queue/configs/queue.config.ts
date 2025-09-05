import { RegisterQueueOptions } from "@nestjs/bullmq";
import {
  QUEUE_FACEBOOK_SYNC,
  QUEUE_WORKFLOW,
} from "src/common/constants/queue.constants";

export const QueueConfigs = [
  {
    name: QUEUE_FACEBOOK_SYNC,
    defaultJobOptions: {
      removeOnComplete: true,
      removeOnFail: { count: 1000, age: 7 * 24 * 60 * 60 * 1000 },
      attempts: 3,
      backoff: { type: "exponential", delay: 1000 },
    },
    streams: { events: { maxLen: 1000 } },
  },
  {
    name: QUEUE_WORKFLOW,
    defaultJobOptions: {
      removeOnComplete: { count: 1000, age: 7 * 24 * 60 * 60 * 1000 },
      removeOnFail: { count: 1000, age: 7 * 24 * 60 * 60 * 1000 },
      attempts: 3,
      backoff: { type: "exponential", delay: 1000 },
    },
    streams: { events: { maxLen: 1000 } },
  },
] satisfies RegisterQueueOptions[];
