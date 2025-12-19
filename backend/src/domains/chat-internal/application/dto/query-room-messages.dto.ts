import { IsInt, IsOptional, IsPositive, IsString } from "class-validator";

export class QueryRoomMessagesDto {
  @IsOptional()
  @IsInt()
  @IsPositive()
  limit?: number;

  @IsOptional()
  @IsString()
  beforeId?: string;
}
