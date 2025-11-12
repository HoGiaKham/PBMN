import { IsInt, IsOptional, IsPositive, IsUUID } from "class-validator";

export class QueryRoomMessagesDto {
  @IsOptional()
  @IsInt()
  @IsPositive()
  limit?: number;

  @IsOptional()
  @IsUUID()
  beforeId?: string;
}

