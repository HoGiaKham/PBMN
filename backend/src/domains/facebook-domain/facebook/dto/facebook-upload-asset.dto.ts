import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsIn,
} from "class-validator";

export class FacebookUploadAssetDto {
  @IsString()
  @IsNotEmpty()
  accountId: string;

  @IsString()
  @IsNotEmpty()
  adChannelId: string;

  @IsString()
  @IsNotEmpty()
  providerAdChannelId: string; // act_...

  @IsUrl({ protocols: ["http", "https"], require_tld: false })
  @IsNotEmpty()
  url: string; // URL public trả về từ upload nội bộ

  @IsOptional()
  @IsIn(["image", "video"])
  kind?: "image" | "video"; // nếu không truyền, có thể suy luận từ file.type

  @IsOptional()
  @IsString()
  title?: string; // optional (video)

  @IsOptional()
  @IsString()
  description?: string; // optional (video)
}
