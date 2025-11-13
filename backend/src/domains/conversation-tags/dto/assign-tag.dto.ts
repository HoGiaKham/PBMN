import { IsNotEmpty, IsString } from "class-validator";

/**
 * DTO gắn tag vào conversation
 */
export class AssignTagDto {
  @IsString()
  @IsNotEmpty()
  conversationId: string;

  @IsString()
  @IsNotEmpty()
  tagId: string;
}
