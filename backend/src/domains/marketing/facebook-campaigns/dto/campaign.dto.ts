import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { CampaignObjective } from 'src/domains/facebook/types';
 
export class CampaignDto {
  @IsNotEmpty()
  @IsString()
  name!: string;

  @IsEnum(CampaignObjective)
  objective!: CampaignObjective;
}
