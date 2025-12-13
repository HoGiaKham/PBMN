import { IsDateString, IsOptional, IsString } from "class-validator";

export class TelesalesTaskStatisticRequestDto {
  @IsDateString()
  fromDate: string;

  @IsDateString()
  toDate: string;

  @IsOptional()
  @IsString()
  groupId?: string;

  @IsOptional()
  @IsString()
  flowId?: string;
}

export class TelesalesTaskStatisticUserDto {
  userId: string;
  fullName: string;
  taskCount: number;
  percentage: number;
}

export class TelesalesTaskStatisticFlowDto {
  flowId: string;
  flowName: string;
  totalTasks: number;
  users: TelesalesTaskStatisticUserDto[];
}

export class TelesalesTaskStatisticGroupDto {
  groupId: string;
  groupName: string;
  totalTasks: number;
  flows: TelesalesTaskStatisticFlowDto[];
}

export class TelesalesTaskStatisticResponseDto {
  range: {
    fromDate: string;
    toDate: string;
  };
  groups: TelesalesTaskStatisticGroupDto[];
}

