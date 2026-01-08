import { IsOptional, IsString } from 'class-validator';

export class UpdateChannelFlowAssignmentDto {
  @IsOptional()
  @IsString()
  flowId?: string | null;
}