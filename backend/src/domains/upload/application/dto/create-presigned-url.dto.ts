import { IsNotEmpty, IsOptional, IsString } from "class-validator";

/**
 * DTO tạo presigned URL
 */
export class CreatePresignedUrlDto {
  @IsString()
  @IsNotEmpty()
  originalName: string;

  @IsString()
  @IsNotEmpty()
  mimeType: string;

  @IsOptional()
  @IsString()
  destination?: string;
}
