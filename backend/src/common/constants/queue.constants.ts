export const PREFIX_QUEUE = 'bull_queue';
export const QUEUE_FACEBOOK_SYNC = 'facebook_sync';
export const QUEUE_REPORT = 'report';

export const JOBS = {
  SYNC_AD_ACCOUNT: 'adaccount',
  SYNC_CAMPAIGNS: 'campaign',
} as const;

export type JobName = (typeof JOBS)[keyof typeof JOBS];

export const FACEBOOK_QUEUE_EVENTS = 'FACEBOOK_QUEUE_EVENTS';
