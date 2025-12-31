import { IsString, IsNotEmpty } from "class-validator";

export class CreateInternalNoteDto {
  /**
   * Nội dung ghi chú
   */
  @IsString()
  @IsNotEmpty()
  content: string;
}

