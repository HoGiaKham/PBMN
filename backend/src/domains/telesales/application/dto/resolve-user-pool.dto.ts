export interface ResolveUserPoolDto {
  flowId?: string;
  channelId?: string;
  isExistingCustomer?: boolean;
  existingGroupUserId?: string | null;
}

