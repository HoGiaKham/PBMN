import {
  IsString,
  IsOptional,
  IsNumber,
  IsNotEmpty,
  IsArray,
} from "class-validator";

export class ConnectFacebookPageDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  accessToken: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  pictureUrl?: string;

  @IsNumber()
  @IsNotEmpty()
  accountId: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tasks?: string[];

  @IsOptional()
  @IsString()
  businessId?: string;

  @IsOptional()
  @IsString()
  businessName?: string;
  isConnected?: boolean;
  initialConnected?: boolean;
}
