import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsString,
} from "class-validator";

export class ResolveTelesalesFlowUsersDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsString({ each: true })
  groupIds: string[];
}

