import {
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsUUID,
  ValidateIf,
} from "class-validator";

export class MarkMessagesReadDto {
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID(undefined, { each: true })
  messageIds?: string[];

  @ValidateIf((o) => !o.messageIds?.length)
  @IsUUID()
  upToMessageId?: string;
}

