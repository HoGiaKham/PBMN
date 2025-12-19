import { IsString } from "class-validator";

export class CreateDirectConversationDto {
  @IsString()
  recipientId: string;
}
