import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from "class-validator";

export class UpdateFacebookCampaignStatusDto {
  @IsNotEmpty()
  @IsNumber()
  accountId: number;

  @IsNotEmpty()
  @IsNumber()
  adChannelId: number;

  @IsNotEmpty()
  @IsString()
  providerAdChannelId: string;

  @IsNotEmpty()
  @IsString()
  requestId: string;

  @IsEnum(["ACTIVE", "PAUSED", "DELETED"])
  status: "ACTIVE" | "PAUSED" | "DELETED";

  @IsOptional()
  @IsString()
  accessToken?: string;
}
