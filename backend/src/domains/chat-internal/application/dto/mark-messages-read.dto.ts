import {
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsString,
  ValidateIf,
} from "class-validator";

export class MarkMessagesReadDto {
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  messageIds?: string[];

  @ValidateIf((o) => !o.messageIds?.length)
  @IsString()
  upToMessageId?: string;
}
