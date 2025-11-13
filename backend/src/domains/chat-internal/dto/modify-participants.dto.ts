import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsString,
  ValidateIf,
} from "class-validator";

export class AddParticipantsDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  userIds: string[];

  @ValidateIf((o) => o.makeAdmins !== undefined)
  @IsBoolean()
  makeAdmins?: boolean;
}

export class RemoveParticipantsDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  userIds: string[];
}
