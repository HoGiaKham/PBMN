import { IsString, IsOptional, IsNumber, IsNotEmpty } from 'class-validator';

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
}
