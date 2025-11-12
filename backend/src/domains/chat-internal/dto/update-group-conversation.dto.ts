import { IsOptional, IsString, MaxLength } from "class-validator";

export class UpdateGroupConversationDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

