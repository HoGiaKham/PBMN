import { IsOptional, IsString, MaxLength } from "class-validator";

export class SearchMembersDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  keyword?: string;
}

