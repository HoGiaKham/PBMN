import { IsOptional, IsString } from "class-validator";

export class LookupOrdersDto {
  @IsOptional()
  @IsString()
  phone?: string; // Tìm orders theo số điện thoại (customer_phone hoặc customer.phones)

  @IsOptional()
  @IsString()
  psid?: string; // Tìm orders theo psid (source_platform_id hoặc customer.metadata.sources.psid)

  @IsOptional()
  @IsString()
  conversationId?: string; // Tìm orders theo conversationId
}

