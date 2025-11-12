import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  Min,
  ValidateIf,
} from "class-validator";

export class AddParticipantsDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsInt({ each: true })
  @Min(1, { each: true })
  userIds: number[];

  @ValidateIf((o) => o.makeAdmins !== undefined)
  @IsBoolean()
  makeAdmins?: boolean;
}

export class RemoveParticipantsDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsInt({ each: true })
  @Min(1, { each: true })
  userIds: number[];
}

