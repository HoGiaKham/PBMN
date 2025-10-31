import { IsNumber } from "class-validator";

/**
 * DTO cho việc gán conversation cho user
 * POST /facebook/conversations/:conversationId/assign
 */
export class AssignConversationDto {
  @IsNumber()
  userId: number;
}

