import { IsNotEmpty, IsNumber, IsString } from "class-validator";

/**
 * DTO finalize upload
 */
export class FinalizeUploadDto {
  @IsString()
  @IsNotEmpty()
  sessionId: string;

  @IsNumber()
  @IsNotEmpty()
  size: number;
}


