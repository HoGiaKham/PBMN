import { IsNotEmpty, IsNumber } from "class-validator";

/**
 * DTO gắn tag vào conversation
 */
export class AssignTagDto {
  @IsNumber()
  @IsNotEmpty()
  conversationId: number;

  @IsNumber()
  @IsNotEmpty()
  tagId: number;
}

