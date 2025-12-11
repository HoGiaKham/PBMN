import { IsNotEmpty, IsString } from "class-validator";

/**
 * DTO cho việc gán conversation cho user
 * POST /facebook/conversations/:conversationId/assign
 */
export class AssignConversationDto {
  @IsString()
  @IsNotEmpty()
  userId: string;
}

