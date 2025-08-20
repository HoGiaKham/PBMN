import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { CampaignObjective } from '../../types';

export class CampaignDto {
  @IsNotEmpty()
  @IsString()
  name!: string;

  @IsEnum(CampaignObjective)
  objective!: CampaignObjective;
}
