import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";

export interface DetermineTaskDto {
  phone: string;
  flowId?: string | null;
  conversationId?: string | null;
  channelId?: string | null;
}

export interface DetermineTaskResult {
  existingTask: TelesalesTaskEntity | null;
  metadata: {
    duplicatePhoneSameChannel: boolean;
    duplicatePhoneDifferentChannel: boolean;
    duplicatePhoneSameFlow: boolean;
    duplicatePhoneDifferentFlow: boolean;
  };
  preferredAssignedUserId: string | null;
}

